using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.Out;

public interface ISaleRepository
{
    Task<IReadOnlyList<Sale>> GetAllAsync(CancellationToken ct = default);
    Task<Sale?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task AddAsync(Sale sale, CancellationToken ct = default);
    Task UpdateAsync(Sale sale, CancellationToken ct = default);
    Task DeleteAsync(Sale sale, CancellationToken ct = default);
}
