using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.Out;

public interface IWasteRepository
{
    Task<IReadOnlyList<WasteRecord>> GetAllAsync(CancellationToken ct = default);
    Task<WasteRecord?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task AddAsync(WasteRecord waste, CancellationToken ct = default);
    Task DeleteAsync(WasteRecord waste, CancellationToken ct = default);
}
