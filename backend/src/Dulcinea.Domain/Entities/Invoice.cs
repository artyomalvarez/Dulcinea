using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Entities;

public sealed record InvoiceItem(
    Guid Id,
    string Description,
    decimal Quantity,
    decimal UnitPrice,
    decimal Amount);

public sealed class Invoice
{
    private readonly List<InvoiceItem> _items = [];

    public Guid Id { get; private set; }
    public Guid BusinessId { get; private set; }
    public string InvoiceNumber { get; private set; } = string.Empty;
    public DateOnly IssueDate { get; private set; }
    public DateOnly DueDate { get; private set; }
    public string BusinessName { get; private set; } = string.Empty;
    public string BusinessTaxId { get; private set; } = string.Empty;
    public string BusinessAddress { get; private set; } = string.Empty;
    public string BusinessPhone { get; private set; } = string.Empty;
    public string BusinessEmail { get; private set; } = string.Empty;
    public string CustomerName { get; private set; } = string.Empty;
    public string? CustomerTaxId { get; private set; }
    public string? CustomerAddress { get; private set; }
    public string? CustomerPhone { get; private set; }
    public string? CustomerEmail { get; private set; }
    public IReadOnlyList<InvoiceItem> Items => _items.AsReadOnly();
    public decimal Subtotal { get; private set; }
    public decimal TaxRatePercent { get; private set; }
    public decimal TaxAmount { get; private set; }
    public decimal Total { get; private set; }
    public string PaymentMethod { get; private set; } = string.Empty;
    public InvoiceStatus Status { get; private set; }
    public string? Notes { get; private set; }
    public Guid? SaleId { get; private set; }
    public string? ElectronicCufe { get; private set; }
    public string? ElectronicStatus { get; private set; }

    private Invoice() { } // EF Core

    public Invoice(
        Guid id,
        Guid businessId,
        string invoiceNumber,
        DateOnly issueDate,
        DateOnly dueDate,
        string businessName,
        string businessTaxId,
        string businessAddress,
        string businessPhone,
        string businessEmail,
        string customerName,
        IEnumerable<InvoiceItem> items,
        decimal taxRatePercent,
        string paymentMethod,
        InvoiceStatus status = InvoiceStatus.Emitida,
        string? customerTaxId = null,
        string? customerAddress = null,
        string? customerPhone = null,
        string? customerEmail = null,
        string? notes = null,
        Guid? saleId = null)
    {
        if (id == Guid.Empty) throw new InvalidInputException(nameof(id), "Id obligatorio.");
        if (businessId == Guid.Empty) throw new InvalidInputException(nameof(businessId), "BusinessId obligatorio.");
        if (string.IsNullOrWhiteSpace(invoiceNumber)) throw new InvalidInputException(nameof(invoiceNumber), "Número de factura obligatorio.");
        if (string.IsNullOrWhiteSpace(customerName)) throw new InvalidInputException(nameof(customerName), "Cliente obligatorio.");

        var itemList = items.ToList();
        if (itemList.Count == 0)
            throw new InvalidInputException(nameof(items), "La factura debe contener al menos una partida.");

        var subtotal = Math.Round(itemList.Sum(i => i.Amount), 2, MidpointRounding.AwayFromZero);
        var safeRate = taxRatePercent < 0m ? 0m : taxRatePercent;
        var taxAmount = Math.Round(subtotal * (safeRate / 100m), 2, MidpointRounding.AwayFromZero);
        var total = Math.Round(subtotal + taxAmount, 2, MidpointRounding.AwayFromZero);

        Id = id;
        BusinessId = businessId;
        InvoiceNumber = invoiceNumber.Trim();
        IssueDate = issueDate;
        DueDate = dueDate;
        BusinessName = businessName.Trim();
        BusinessTaxId = businessTaxId.Trim();
        BusinessAddress = businessAddress.Trim();
        BusinessPhone = businessPhone.Trim();
        BusinessEmail = businessEmail.Trim();
        CustomerName = customerName.Trim();
        CustomerTaxId = customerTaxId?.Trim();
        CustomerAddress = customerAddress?.Trim();
        CustomerPhone = customerPhone?.Trim();
        CustomerEmail = customerEmail?.Trim();
        _items.AddRange(itemList);
        Subtotal = subtotal;
        TaxRatePercent = safeRate;
        TaxAmount = taxAmount;
        Total = total;
        PaymentMethod = string.IsNullOrWhiteSpace(paymentMethod) ? "Efectivo" : paymentMethod.Trim();
        Status = status;
        Notes = notes?.Trim();
        SaleId = saleId;
    }

    public void MarkAsPaid()
    {
        if (Status == InvoiceStatus.Anulada)
            throw new BusinessRuleException("INVOICE_VOIDED", "No se puede marcar como pagada una factura anulada.");
        Status = InvoiceStatus.Pagada;
    }

    public void Void()
    {
        if (Status == InvoiceStatus.Anulada)
            throw new BusinessRuleException("INVOICE_ALREADY_VOIDED", "La factura ya se encuentra anulada.");
        Status = InvoiceStatus.Anulada;
    }

    public void SetElectronicResult(string? cufe, string status)
    {
        ElectronicCufe = cufe;
        ElectronicStatus = status;
    }
}
