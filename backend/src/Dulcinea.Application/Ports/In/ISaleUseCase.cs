using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Application.Ports.In;

public sealed record SaleLineInput(
    Guid ProductId,
    decimal Quantity,
    decimal? OverrideUnitPrice = null);

public sealed record RegisterSaleInput(
    string CustomerName,
    IReadOnlyList<SaleLineInput> Items,
    PaymentMethod PaymentMethod,
    PaymentStatus PaymentStatus,
    decimal? TaxRatePercent = null,
    DateOnly? Date = null,
    string? CustomerPhone = null,
    string? CustomerEmail = null,
    string? Notes = null,
    string? IdempotencyKey = null);

public interface ISaleUseCase
{
    Task<IReadOnlyList<Sale>> GetAllAsync(CancellationToken ct = default);
    Task<Sale> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Sale> RegisterAsync(RegisterSaleInput input, CancellationToken ct = default);
    Task CancelAsync(Guid id, CancellationToken ct = default);
}
