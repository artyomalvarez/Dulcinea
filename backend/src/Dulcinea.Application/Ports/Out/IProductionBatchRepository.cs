using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.Out;

public interface IProductionBatchRepository
{
    Task<IReadOnlyList<ProductionBatch>> GetAllAsync(CancellationToken ct = default);
    Task<ProductionBatch?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<ProductionBatch>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default);
    Task<IReadOnlyList<ProductionBatch>> GetAvailableByProductIdsAsync(IEnumerable<Guid> productIds, CancellationToken ct = default);
    Task AddAsync(ProductionBatch batch, CancellationToken ct = default);
    Task UpdateAsync(ProductionBatch batch, CancellationToken ct = default);
    Task DeleteAsync(ProductionBatch batch, CancellationToken ct = default);
}
