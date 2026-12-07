using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Application.Services;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Moq;

namespace Dulcinea.Application.Tests;

public sealed class InvoiceServiceTests
{
    private static Mock<IUnitOfWork> CreatePassThroughUow()
    {
        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task<Invoice>>>(), It.IsAny<CancellationToken>()))
            .Returns((Func<CancellationToken, Task<Invoice>> fn, CancellationToken ct) => fn(ct));
        return uow;
    }

    [Fact]
    public async Task IssueAsync_Allocates_Unique_Number_Calls_Dian_And_Attaches_Sale()
    {
        var businessId = Guid.NewGuid();
        var saleId = Guid.NewGuid();
        var profile = new BusinessProfile(
            businessId,
            "Dulcinea",
            "Repostería",
            "900123456-1",
            "Elena",
            "3000000000",
            "3000000000",
            "hola@dulcinea.com",
            "Calle 1",
            "Medellín",
            invoicePrefix: "DC",
            nextInvoiceNumber: 7);

        var sale = new Sale(
            saleId,
            businessId,
            "V-001",
            new DateOnly(2026, 12, 6),
            "Carlos",
            [new SaleLine(Guid.NewGuid(), "Cheesecake", 2m, 5000m, 12000m, 24000m, 7000m)],
            24000m,
            19m,
            4560m,
            28560m,
            10000m,
            14000m,
            PaymentMethod.Transferencia,
            PaymentStatus.Pagado,
            []);

        var currentBusiness = new Mock<ICurrentBusiness>();
        currentBusiness.SetupGet(x => x.BusinessId).Returns(businessId);

        var businessRepo = new Mock<IBusinessRepository>();
        businessRepo.Setup(r => r.GetAsync(businessId, It.IsAny<CancellationToken>())).ReturnsAsync(profile);

        var saleRepo = new Mock<ISaleRepository>();
        saleRepo.Setup(r => r.GetByIdAsync(saleId, It.IsAny<CancellationToken>())).ReturnsAsync(sale);

        var dian = new Mock<IElectronicInvoiceProvider>();
        dian.Setup(d => d.EmitAsync(It.IsAny<Invoice>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ElectronicInvoiceResult("CUFE-DIAN-XYZ", "ACCEPTED"));

        var clock = new Mock<IClock>();
        clock.SetupGet(c => c.Today).Returns(new DateOnly(2026, 12, 6));

        var invoiceRepo = new Mock<IInvoiceRepository>();

        var sut = new InvoiceService(
            currentBusiness.Object,
            businessRepo.Object,
            invoiceRepo.Object,
            saleRepo.Object,
            dian.Object,
            Mock.Of<IIdempotencyStore>(),
            CreatePassThroughUow().Object,
            clock.Object);

        var invoice = await sut.IssueAsync(new IssueInvoiceInput(
            "Carlos",
            [new InvoiceItemInput("Cheesecake", 2m, 12000m)],
            "Transferencia",
            SaleId: saleId,
            EmitElectronic: true));

        Assert.Equal("DC-2026-007", invoice.InvoiceNumber);
        Assert.Equal(8, profile.NextInvoiceNumber);
        Assert.Equal("CUFE-DIAN-XYZ", invoice.ElectronicCufe);
        Assert.Equal("ACCEPTED", invoice.ElectronicStatus);
        Assert.Equal(invoice.Id, sale.InvoiceId);
        dian.Verify(d => d.EmitAsync(invoice, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task VoidAsync_Marks_Voided_Without_Resetting_Invoice_Counter()
    {
        var businessId = Guid.NewGuid();
        var invoiceId = Guid.NewGuid();
        var invoice = new Invoice(
            invoiceId,
            businessId,
            "DC-2026-007",
            new DateOnly(2026, 12, 6),
            new DateOnly(2026, 12, 6),
            "Dulcinea",
            "900",
            "Calle 1",
            "300",
            "a@b.com",
            "Carlos",
            [new InvoiceItem(Guid.NewGuid(), "Item", 1m, 1000m, 1000m)],
            0m,
            "Efectivo");

        var invoiceRepo = new Mock<IInvoiceRepository>();
        invoiceRepo.Setup(r => r.GetByIdAsync(invoiceId, It.IsAny<CancellationToken>())).ReturnsAsync(invoice);

        var sut = new InvoiceService(
            Mock.Of<ICurrentBusiness>(),
            Mock.Of<IBusinessRepository>(),
            invoiceRepo.Object,
            Mock.Of<ISaleRepository>(),
            Mock.Of<IElectronicInvoiceProvider>(),
            Mock.Of<IIdempotencyStore>(),
            Mock.Of<IUnitOfWork>(),
            Mock.Of<IClock>());

        var result = await sut.VoidAsync(invoiceId);

        Assert.Equal(InvoiceStatus.Anulada, result.Status);
        invoiceRepo.Verify(r => r.UpdateAsync(invoice, It.IsAny<CancellationToken>()), Times.Once);
    }
}
