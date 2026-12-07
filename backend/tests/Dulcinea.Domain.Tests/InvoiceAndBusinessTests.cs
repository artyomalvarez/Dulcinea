using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Tests;

public sealed class InvoiceAndBusinessTests
{
    [Fact]
    public void Business_Allocates_Monotonic_Unique_Invoice_Numbers()
    {
        var business = new BusinessProfile(
            Guid.NewGuid(), "Dulcinea", "Taller", "901.111-1", "Camila",
            "300", "300", "c@d.com", "Calle 1", "Bogotá",
            invoicePrefix: "FACT", nextInvoiceNumber: 105);

        Assert.Equal("FACT-2026-105", business.AllocateNextInvoiceNumber(2026));
        Assert.Equal("FACT-2026-106", business.AllocateNextInvoiceNumber(2026));
        Assert.Equal(107, business.NextInvoiceNumber);
    }

    [Fact]
    public void Voided_Invoice_Cannot_Be_Marked_As_Paid()
    {
        var invoice = new Invoice(
            Guid.NewGuid(),
            Guid.NewGuid(),
            "FACT-2026-001",
            new DateOnly(2026, 12, 1),
            new DateOnly(2026, 12, 8),
            "Dulcinea", "901", "Dir", "300", "a@b.com",
            "Cliente",
            [new InvoiceItem(Guid.NewGuid(), "Pastel", 1m, 50000m, 50000m)],
            taxRatePercent: 19m,
            paymentMethod: "Efectivo");

        Assert.Equal(50000m, invoice.Subtotal);
        Assert.Equal(9500m, invoice.TaxAmount);
        Assert.Equal(59500m, invoice.Total);

        invoice.Void();
        Assert.Equal(InvoiceStatus.Anulada, invoice.Status);

        var ex = Assert.Throws<BusinessRuleException>(() => invoice.MarkAsPaid());
        Assert.Equal("INVOICE_VOIDED", ex.Code);
    }
}
