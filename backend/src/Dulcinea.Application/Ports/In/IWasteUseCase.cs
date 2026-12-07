using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Application.Ports.In;

public sealed record RegisterWasteInput(
    WasteType Type,
    Guid? ItemId,
    string? ItemName,
    decimal Quantity,
    string Unit,
    WasteReason Reason,
    DateOnly? Date = null,
    string? Notes = null);

public interface IWasteUseCase
{
    Task<IReadOnlyList<WasteRecord>> GetAllAsync(CancellationToken ct = default);
    Task<WasteRecord> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<WasteRecord> RegisterAsync(RegisterWasteInput input, CancellationToken ct = default);
    Task DeleteAsync(Guid id, CancellationToken ct = default);
}
