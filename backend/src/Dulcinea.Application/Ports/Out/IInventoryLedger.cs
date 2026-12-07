using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.Out;

/// <summary>
/// Libro mayor inmutable de entradas y salidas de inventario.
/// </summary>
public interface IInventoryLedger
{
    Task AppendAsync(InventoryMovement movement, CancellationToken ct = default);
    Task<IReadOnlyList<InventoryMovement>> GetMovementsAsync(Guid? ingredientId = null, CancellationToken ct = default);
}
