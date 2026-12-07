using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Entities;

public sealed class WasteRecord
{
    public Guid Id { get; private set; }
    public Guid BusinessId { get; private set; }
    public DateOnly Date { get; private set; }
    public WasteType Type { get; private set; }
    public Guid? ItemId { get; private set; }
    public string ItemName { get; private set; } = string.Empty;
    public decimal Quantity { get; private set; }
    public string Unit { get; private set; } = string.Empty;
    public decimal DirectCostLost { get; private set; }
    public decimal PotentialRevenueLost { get; private set; }
    public WasteReason Reason { get; private set; }
    public string? Notes { get; private set; }

    private WasteRecord() { } // EF Core

    public WasteRecord(
        Guid id,
        Guid businessId,
        DateOnly date,
        WasteType type,
        string itemName,
        decimal quantity,
        string unit,
        decimal directCostLost,
        decimal potentialRevenueLost,
        WasteReason reason,
        Guid? itemId = null,
        string? notes = null)
    {
        if (id == Guid.Empty) throw new InvalidInputException(nameof(id), "Id obligatorio.");
        if (businessId == Guid.Empty) throw new InvalidInputException(nameof(businessId), "BusinessId obligatorio.");
        if (string.IsNullOrWhiteSpace(itemName)) throw new InvalidInputException(nameof(itemName), "El nombre del ítem es obligatorio.");
        if (quantity <= 0m) throw new InvalidInputException(nameof(quantity), "La cantidad debe ser mayor a 0.");
        if (directCostLost < 0m) throw new InvalidInputException(nameof(directCostLost), "El costo perdido no puede ser negativo.");

        Id = id;
        BusinessId = businessId;
        Date = date;
        Type = type;
        ItemId = itemId;
        ItemName = itemName.Trim();
        Quantity = Math.Round(quantity, 4, MidpointRounding.AwayFromZero);
        Unit = string.IsNullOrWhiteSpace(unit) ? "pza" : unit.Trim();
        DirectCostLost = Math.Round(directCostLost, 2, MidpointRounding.AwayFromZero);
        PotentialRevenueLost = Math.Round(Math.Max(0m, potentialRevenueLost), 2, MidpointRounding.AwayFromZero);
        Reason = reason;
        Notes = notes?.Trim();
    }
}
