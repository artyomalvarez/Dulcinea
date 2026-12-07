using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.In;

public sealed record RegisterProductionBatchInput(
    Guid ProductId,
    decimal NumberOfBatches,
    DateOnly? Date = null,
    string? Notes = null,
    string? IdempotencyKey = null);

public interface IProductionBatchUseCase
{
    Task<IReadOnlyList<ProductionBatch>> GetAllAsync(CancellationToken ct = default);
    Task<ProductionBatch> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<ProductionBatch> RegisterAsync(RegisterProductionBatchInput input, CancellationToken ct = default);
    Task CancelAsync(Guid id, CancellationToken ct = default);
}
