using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.In;

public sealed record InvoiceItemInput(
    string Description,
    decimal Quantity,
    decimal UnitPrice);

public sealed record IssueInvoiceInput(
    string CustomerName,
    IReadOnlyList<InvoiceItemInput> Items,
    string PaymentMethod,
    DateOnly? IssueDate = null,
    DateOnly? DueDate = null,
    decimal? TaxRatePercent = null,
    string? CustomerTaxId = null,
    string? CustomerAddress = null,
    string? CustomerPhone = null,
    string? CustomerEmail = null,
    string? Notes = null,
    Guid? SaleId = null,
    bool EmitElectronic = false,
    string? IdempotencyKey = null);

public interface IInvoiceUseCase
{
    Task<IReadOnlyList<Invoice>> GetAllAsync(CancellationToken ct = default);
    Task<Invoice> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Invoice> IssueAsync(IssueInvoiceInput input, CancellationToken ct = default);
    Task<Invoice> MarkAsPaidAsync(Guid id, CancellationToken ct = default);
    Task<Invoice> VoidAsync(Guid id, CancellationToken ct = default);
}
