using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Application.Services;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Moq;

namespace Dulcinea.Application.Tests;

public sealed class ProductionBatchServiceTests
{
    private static Mock<IUnitOfWork> CreatePassThroughUow()
    {
        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<ProductionBatch>>>(), It.IsAny<CancellationToken>()))
            .Returns((Func<CancellationToken, Task<ProductionBatch>> fn, CancellationToken ct) => fn(ct));
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task>>(), It.IsAny<CancellationToken>()))
            .Returns((Func<CancellationToken, Task> fn, CancellationToken ct) => fn(ct));
        return uow;
    }

    [Fact]
    public async Task RegisterAsync_Deducts_Ingredients_Saves_Snapshot_And_Movements()
    {
        var businessId = Guid.NewGuid();
        var flourId = Guid.NewGuid();
        var productId = Guid.NewGuid();

        var flour = new Ingredient(flourId, businessId, "Harina", "Harinas y Polvos", 1000m, UnitOfMeasure.G, 4000m, currentStock: 2000m);
        var product = new Product(
            productId,
            businessId,
            "Galletas",
            "Galletas",
            [new RecipeIngredient(flourId, "Harina", 500m, UnitOfMeasure.G, 2000m)],
            otherDirectCosts: 500m,
            batchYieldUnits: 10m,
            yieldUnitName: "pza",
            suggestedMarginPercent: 50m,
            sellingPrice: 1000m);

        var currentBusiness = new Mock<ICurrentBusiness>();
        currentBusiness.SetupGet(x => x.BusinessId).Returns(businessId);

        var productRepo = new Mock<IProductRepository>();
        productRepo.Setup(r => r.GetByIdAsync(productId, It.IsAny<CancellationToken>())).ReturnsAsync(product);

        var ingredientRepo = new Mock<IIngredientRepository>();
        ingredientRepo.Setup(r => r.GetByIdsAsync(It.IsAny<IEnumerable<Guid>>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync([flour]);

        ProductionBatch? savedBatch = null;
        var batchRepo = new Mock<IProductionBatchRepository>();
        batchRepo.Setup(r => r.AddAsync(It.IsAny<ProductionBatch>(), It.IsAny<CancellationToken>()))
            .Callback<ProductionBatch, CancellationToken>((b, _) => savedBatch = b)
            .Returns(Task.CompletedTask);

        var ledger = new Mock<IInventoryLedger>();
        var idempotency = new Mock<IIdempotencyStore>();
        var clock = new Mock<IClock>();
        clock.SetupGet(c => c.Today).Returns(new DateOnly(2026, 12, 6));
        clock.SetupGet(c => c.UtcNow).Returns(new DateTimeOffset(2026, 12, 6, 12, 0, 0, TimeSpan.Zero));

        var uow = CreatePassThroughUow();
        var sut = new ProductionBatchService(
            currentBusiness.Object,
            productRepo.Object,
            ingredientRepo.Object,
            batchRepo.Object,
            ledger.Object,
            idempotency.Object,
            uow.Object,
            clock.Object);

        var result = await sut.RegisterAsync(new RegisterProductionBatchInput(productId, 2m, IdempotencyKey: "batch-key-1"));

        Assert.Equal(20m, result.TotalUnitsProduced);
        Assert.Equal(1000m, flour.CurrentStock);
        Assert.Single(result.RecipeSnapshot);
        Assert.NotNull(savedBatch);
        ledger.Verify(l => l.AppendAsync(
            It.Is<InventoryMovement>(m => m.Type == MovementType.ExitBatch && m.IngredientId == flourId && m.Quantity == 1000m),
            It.IsAny<CancellationToken>()), Times.Once);
        idempotency.Verify(s => s.SaveResponseJsonAsync("production-batch:register", "batch-key-1", result.Id.ToString("D"), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task RegisterAsync_With_Same_IdempotencyKey_Replays_Existing_Batch()
    {
        var businessId = Guid.NewGuid();
        var existingId = Guid.NewGuid();
        var existingBatch = new ProductionBatch(
            existingId,
            businessId,
            "L-20261206-ABC123",
            new DateOnly(2026, 12, 6),
            Guid.NewGuid(),
            "Brownie",
            1m,
            10m,
            10m,
            5000m,
            500m);

        var idempotency = new Mock<IIdempotencyStore>();
        idempotency.Setup(s => s.GetResponseJsonAsync("production-batch:register", "key-dup", It.IsAny<CancellationToken>()))
            .ReturnsAsync(existingId.ToString("D"));

        var batchRepo = new Mock<IProductionBatchRepository>();
        batchRepo.Setup(r => r.GetByIdAsync(existingId, It.IsAny<CancellationToken>())).ReturnsAsync(existingBatch);

        var uow = CreatePassThroughUow();
        var sut = new ProductionBatchService(
            Mock.Of<ICurrentBusiness>(),
            Mock.Of<IProductRepository>(),
            Mock.Of<IIngredientRepository>(),
            batchRepo.Object,
            Mock.Of<IInventoryLedger>(),
            idempotency.Object,
            uow.Object,
            Mock.Of<IClock>());

        var result = await sut.RegisterAsync(new RegisterProductionBatchInput(Guid.NewGuid(), 1m, IdempotencyKey: "key-dup"));

        Assert.Same(existingBatch, result);
        uow.Verify(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<ProductionBatch>>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CancelAsync_Throws_When_Batch_Has_Sold_Units()
    {
        var businessId = Guid.NewGuid();
        var batchId = Guid.NewGuid();
        var batch = new ProductionBatch(
            batchId,
            businessId,
            "L-001",
            new DateOnly(2026, 12, 6),
            Guid.NewGuid(),
            "Torta",
            1m,
            8m,
            8m,
            8000m,
            1000m,
            unitsSold: 3m);

        var currentBusiness = new Mock<ICurrentBusiness>();
        currentBusiness.SetupGet(x => x.BusinessId).Returns(businessId);

        var batchRepo = new Mock<IProductionBatchRepository>();
        batchRepo.Setup(r => r.GetByIdAsync(batchId, It.IsAny<CancellationToken>())).ReturnsAsync(batch);

        var uow = CreatePassThroughUow();
        var sut = new ProductionBatchService(
            currentBusiness.Object,
            Mock.Of<IProductRepository>(),
            Mock.Of<IIngredientRepository>(),
            batchRepo.Object,
            Mock.Of<IInventoryLedger>(),
            Mock.Of<IIdempotencyStore>(),
            uow.Object,
            Mock.Of<IClock>());

        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() => sut.CancelAsync(batchId));
        Assert.Equal("BATCH_HAS_SALES", ex.Code);
        batchRepo.Verify(r => r.DeleteAsync(It.IsAny<ProductionBatch>(), It.IsAny<CancellationToken>()), Times.Never);
    }
}
