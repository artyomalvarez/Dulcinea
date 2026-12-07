using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Entities;

/// <summary>
/// Libro mayor inmutable (ledger) de entradas y salidas de inventario para auditoría completa.
/// Nunca se actualiza ni elimina; toda corrección se registra como un movimiento de reversión.
/// </summary>
public sealed class InventoryMovement
{
    public Guid Id { get; private set; }
    public Guid BusinessId { get; private set; }
    public MovementType Type { get; private set; }
    public DateOnly Date { get; private set; }
    public DateTimeOffset CreatedAtUtc { get; private set; }
    public Guid? IngredientId { get; private set; }
    public Guid? BatchId { get; private set; }
    public Guid? SaleId { get; private set; }
    public Guid? WasteId { get; private set; }
    public decimal Quantity { get; private set; }
    public string Unit { get; private set; } = string.Empty;
    public decimal? UnitCost { get; private set; }
    public Guid? ReferenceMovementId { get; private set; }
    public string? Notes { get; private set; }

    private InventoryMovement() { } // EF Core

    public InventoryMovement(
        Guid id,
        Guid businessId,
        MovementType type,
        DateOnly date,
        DateTimeOffset createdAtUtc,
        decimal quantity,
        string unit,
        Guid? ingredientId = null,
        Guid? batchId = null,
        Guid? saleId = null,
        Guid? wasteId = null,
        decimal? unitCost = null,
        Guid? referenceMovementId = null,
        string? notes = null)
    {
        if (id == Guid.Empty) throw new InvalidInputException(nameof(id), "Id obligatorio.");
        if (businessId == Guid.Empty) throw new InvalidInputException(nameof(businessId), "BusinessId obligatorio.");
        if (quantity <= 0m) throw new InvalidInputException(nameof(quantity), "La cantidad del movimiento debe ser positiva.");

        Id = id;
        BusinessId = businessId;
        Type = type;
        Date = date;
        CreatedAtUtc = createdAtUtc;
        Quantity = Math.Round(quantity, 4, MidpointRounding.AwayFromZero);
        Unit = string.IsNullOrWhiteSpace(unit) ? "pza" : unit.Trim();
        IngredientId = ingredientId;
        BatchId = batchId;
        SaleId = saleId;
        WasteId = wasteId;
        UnitCost = unitCost.HasValue ? Math.Round(unitCost.Value, 2, MidpointRounding.AwayFromZero) : null;
        ReferenceMovementId = referenceMovementId;
        Notes = notes?.Trim();
    }
}
