using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Application.Services;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Moq;

namespace Dulcinea.Application.Tests;

public sealed class SaleServiceTests
{
    private static Mock<IUnitOfWork> CreatePassThroughUow()
    {
        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<Sale>>>(), It.IsAny<CancellationToken>()))
            .Returns((Func<CancellationToken, Task<Sale>> fn, CancellationToken ct) => fn(ct));
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task>>(), It.IsAny<CancellationToken>()))
            .Returns((Func<CancellationToken, Task> fn, CancellationToken ct) => fn(ct));
        return uow;
    }

    [Fact]
    public async Task RegisterAsync_Allocates_Fifo_And_Computes_Server_Totals()
    {
        var businessId = Guid.NewGuid();
        var productId = Guid.NewGuid();

        var product = new Product(
            productId,
            businessId,
            "Rol de Canela",
            "Panadería",
            [],
            otherDirectCosts: 1000m,
            batchYieldUnits: 1m,
            yieldUnitName: "pza",
            suggestedMarginPercent: 50m,
            sellingPrice: 3000m);

        var oldBatch = new ProductionBatch(Guid.NewGuid(), businessId, "L-001", new DateOnly(2026, 12, 1), productId, "Rol de Canela", 1m, 4m, 4m, 4000m, 1000m);
        var newBatch = new ProductionBatch(Guid.NewGuid(), businessId, "L-002", new DateOnly(2026, 12, 5), productId, "Rol de Canela", 1m, 5m, 5m, 5000m, 1000m);

        var currentBusiness = new Mock<ICurrentBusiness>();
        currentBusiness.SetupGet(x => x.BusinessId).Returns(businessId);

        var productRepo = new Mock<IProductRepository>();
        productRepo.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>(), It.IsAny<CancellationToken>())).ReturnsAsync([product]);

        var batchRepo = new Mock<IProductionBatchRepository>();
        batchRepo.Setup(r => r.GetAvailableByProductIdsAsync(It.IsAny<IEnumerable<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([newBatch, oldBatch]);

        var saleRepo = new Mock<ISaleRepository>();
        var businessRepo = new Mock<IBusinessRepository>();
        var ledger = new Mock<IInventoryLedger>();
        var clock = new Mock<IClock>();
        clock.SetupGet(c => c.Today).Returns(new DateOnly(2026, 12, 6));
        clock.SetupGet(c => c.UtcNow).Returns(new DateTimeOffset(2026, 12, 6, 15, 0, 0, TimeSpan.Zero));

        var sut = new SaleService(
            currentBusiness.Object,
            productRepo.Object,
            batchRepo.Object,
            saleRepo.Object,
            Mock.Of<IInvoiceRepository>(),
            businessRepo.Object,
            ledger.Object,
            Mock.Of<IIdempotencyStore>(),
            CreatePassThroughUow().Object,
            clock.Object);

        var sale = await sut.RegisterAsync(new RegisterSaleInput(
            "Ana",
            [new SaleLineInput(productId, 6m)],
            PaymentMethod.Efectivo,
            PaymentStatus.Pagado,
            TaxRatePercent: 10m));

        Assert.Equal(18000m, sale.Subtotal);
        Assert.Equal(1800m, sale.TaxAmount);
        Assert.Equal(19800m, sale.TotalAmount);
        Assert.Equal(0m, oldBatch.AvailableUnits);
        Assert.Equal(3m, newBatch.AvailableUnits);
        Assert.Equal(2, sale.Allocations.Count);
        saleRepo.Verify(r => r.AddAsync(sale, It.IsAny<CancellationToken>()), Times.Once);
        ledger.Verify(l => l.AppendAsync(It.Is<InventoryMovement>(m => m.Type == MovementType.ExitSale && m.SaleId == sale.Id), It.IsAny<CancellationToken>()), Times.Exactly(2));
    }

    [Fact]
    public async Task RegisterAsync_Throws_InsufficientStock_Without_Persisting_Sale()
    {
        var businessId = Guid.NewGuid();
        var productId = Guid.NewGuid();
        var product = new Product(productId, businessId, "Tarta", "Tartas", [], 500m, 1m, "pza", 50m, 2000m);
        var batch = new ProductionBatch(Guid.NewGuid(), businessId, "L-001", new DateOnly(2026, 12, 6), productId, "Tarta", 1m, 2m, 2m, 1000m, 500m);

        var currentBusiness = new Mock<ICurrentBusiness>();
        currentBusiness.SetupGet(x => x.BusinessId).Returns(businessId);

        var productRepo = new Mock<IProductRepository>();
        productRepo.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>(), It.IsAny<CancellationToken>())).ReturnsAsync([product]);

        var batchRepo = new Mock<IProductionBatchRepository>();
        batchRepo.Setup(r => r.GetAvailableByProductIdsAsync(It.IsAny<IEnumerable<Guid>>(), It.IsAny<CancellationToken>())).ReturnsAsync([batch]);

        var saleRepo = new Mock<ISaleRepository>();
        var uow = CreatePassThroughUow();

        var sut = new SaleService(
            currentBusiness.Object,
            productRepo.Object,
            batchRepo.Object,
            saleRepo.Object,
            Mock.Of<IInvoiceRepository>(),
            Mock.Of<IBusinessRepository>(),
            Mock.Of<IInventoryLedger>(),
            Mock.Of<IIdempotencyStore>(),
            uow.Object,
            Mock.Of<IClock>());

        await Assert.ThrowsAsync<InsufficientStockException>(() => sut.RegisterAsync(
            new RegisterSaleInput("Luis", [new SaleLineInput(productId, 5m)], PaymentMethod.Transferencia, PaymentStatus.Pagado)));

        Assert.Equal(2m, batch.AvailableUnits);
        saleRepo.Verify(r => r.AddAsync(It.IsAny<Sale>(), It.IsAny<CancellationToken>()), Times.Never);
        uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CancelAsync_Reverts_Saved_Allocations_And_Appends_Reversals()
    {
        var businessId = Guid.NewGuid();
        var batchId = Guid.NewGuid();
        var saleId = Guid.NewGuid();

        var batch = new ProductionBatch(batchId, businessId, "L-001", new DateOnly(2026, 12, 6), Guid.NewGuid(), "Tarta", 1m, 5m, 5m, 2500m, 500m, unitsSold: 3m);
        var sale = new Sale(
            saleId,
            businessId,
            "V-20261206-001",
            new DateOnly(2026, 12, 6),
            "Cliente",
            [new SaleLine(batch.ProductId, "Tarta", 3m, 500m, 1500m, 4500m, 1000m)],
            4500m,
            0m,
            0m,
            4500m,
            1500m,
            3000m,
            PaymentMethod.Efectivo,
            PaymentStatus.Pagado,
            [new SaleAllocation(batchId, 3m, 1500m)]);

        var currentBusiness = new Mock<ICurrentBusiness>();
        currentBusiness.SetupGet(x => x.BusinessId).Returns(businessId);

        var saleRepo = new Mock<ISaleRepository>();
        saleRepo.Setup(r => r.GetByIdAsync(saleId, It.IsAny<CancellationToken>())).ReturnsAsync(sale);

        var batchRepo = new Mock<IProductionBatchRepository>();
        batchRepo.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>(), It.IsAny<CancellationToken>())).ReturnsAsync([batch]);

        var ledger = new Mock<IInventoryLedger>();
        var clock = new Mock<IClock>();
        clock.SetupGet(c => c.Today).Returns(new DateOnly(2026, 12, 6));

        var sut = new SaleService(
            currentBusiness.Object,
            Mock.Of<IProductRepository>(),
            batchRepo.Object,
            saleRepo.Object,
            Mock.Of<IInvoiceRepository>(),
            Mock.Of<IBusinessRepository>(),
            ledger.Object,
            Mock.Of<IIdempotencyStore>(),
            CreatePassThroughUow().Object,
            clock.Object);

        await sut.CancelAsync(saleId);

        Assert.Equal(5m, batch.AvailableUnits);
        saleRepo.Verify(r => r.DeleteAsync(sale, It.IsAny<CancellationToken>()), Times.Once);
        ledger.Verify(l => l.AppendAsync(It.Is<InventoryMovement>(m => m.Type == MovementType.Reversal && m.Quantity == 3m), It.IsAny<CancellationToken>()), Times.Once);
    }
}
