using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Entities;

public sealed record SaleLine(
    Guid ProductId,
    string ProductName,
    decimal Quantity,
    decimal UnitCost,
    decimal UnitPrice,
    decimal TotalPrice,
    decimal UnitProfit);

public sealed record SaleAllocation(
    Guid BatchId,
    decimal Units,
    decimal UnitPrice);

public sealed class Sale
{
    private readonly List<SaleLine> _items = [];
    private readonly List<SaleAllocation> _allocations = [];

    public Guid Id { get; private set; }
    public Guid BusinessId { get; private set; }
    public string SaleNumber { get; private set; } = string.Empty;
    public DateOnly Date { get; private set; }
    public string CustomerName { get; private set; } = string.Empty;
    public string? CustomerPhone { get; private set; }
    public string? CustomerEmail { get; private set; }
    public IReadOnlyList<SaleLine> Items => _items.AsReadOnly();
    public decimal Subtotal { get; private set; }
    public decimal TaxRatePercent { get; private set; }
    public decimal TaxAmount { get; private set; }
    public decimal TotalAmount { get; private set; }
    public decimal TotalCost { get; private set; }
    public decimal NetProfit { get; private set; }
    public PaymentMethod PaymentMethod { get; private set; }
    public PaymentStatus PaymentStatus { get; private set; }
    public string? Notes { get; private set; }
    public Guid? InvoiceId { get; private set; }
    public IReadOnlyList<SaleAllocation> Allocations => _allocations.AsReadOnly();

    private Sale() { } // EF Core

    public Sale(
        Guid id,
        Guid businessId,
        string saleNumber,
        DateOnly date,
        string customerName,
        IEnumerable<SaleLine> items,
        decimal subtotal,
        decimal taxRatePercent,
        decimal taxAmount,
        decimal totalAmount,
        decimal totalCost,
        decimal netProfit,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        IEnumerable<SaleAllocation> allocations,
        string? customerPhone = null,
        string? customerEmail = null,
        string? notes = null,
        Guid? invoiceId = null)
    {
        if (id == Guid.Empty) throw new InvalidInputException(nameof(id), "Id obligatorio.");
        if (businessId == Guid.Empty) throw new InvalidInputException(nameof(businessId), "BusinessId obligatorio.");
        if (string.IsNullOrWhiteSpace(saleNumber)) throw new InvalidInputException(nameof(saleNumber), "Número de venta obligatorio.");
        if (string.IsNullOrWhiteSpace(customerName)) throw new InvalidInputException(nameof(customerName), "Cliente obligatorio.");

        var itemList = items.ToList();
        if (itemList.Count == 0)
            throw new InvalidInputException(nameof(items), "La venta debe incluir al menos un producto.");

        Id = id;
        BusinessId = businessId;
        SaleNumber = saleNumber.Trim();
        Date = date;
        CustomerName = customerName.Trim();
        CustomerPhone = customerPhone?.Trim();
        CustomerEmail = customerEmail?.Trim();
        _items.AddRange(itemList);
        Subtotal = Math.Round(subtotal, 2, MidpointRounding.AwayFromZero);
        TaxRatePercent = Math.Round(taxRatePercent, 2, MidpointRounding.AwayFromZero);
        TaxAmount = Math.Round(taxAmount, 2, MidpointRounding.AwayFromZero);
        TotalAmount = Math.Round(totalAmount, 2, MidpointRounding.AwayFromZero);
        TotalCost = Math.Round(totalCost, 2, MidpointRounding.AwayFromZero);
        NetProfit = Math.Round(netProfit, 2, MidpointRounding.AwayFromZero);
        PaymentMethod = paymentMethod;
        PaymentStatus = paymentStatus;
        _allocations.AddRange(allocations);
        Notes = notes?.Trim();
        InvoiceId = invoiceId;
    }

    public void AttachInvoice(Guid invoiceId)
    {
        if (invoiceId == Guid.Empty) throw new InvalidInputException(nameof(invoiceId), "Id de factura inválido.");
        InvoiceId = invoiceId;
    }
}
