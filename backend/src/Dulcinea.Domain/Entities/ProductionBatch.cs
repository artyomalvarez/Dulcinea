using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Entities;

/// <summary>
/// Copia inmutable de los insumos consumidos en el momento de hornear el lote (para auditoría y reversión exacta).
/// </summary>
public sealed record RecipeSnapshot(
    Guid IngredientId,
    string Name,
    decimal Quantity,
    UnitOfMeasure RecipeUnit,
    decimal DeductedInPurchaseUnit,
    UnitOfMeasure PurchaseUnit,
    decimal Cost);

public sealed class ProductionBatch
{
    private readonly List<RecipeSnapshot> _recipeSnapshot = [];

    public Guid Id { get; private set; }
    public Guid BusinessId { get; private set; }
    public string BatchCode { get; private set; } = string.Empty;
    public DateOnly Date { get; private set; }
    public Guid ProductId { get; private set; }
    public string ProductName { get; private set; } = string.Empty;
    public decimal NumberOfBatches { get; private set; }
    public decimal UnitsPerBatch { get; private set; }
    public decimal TotalUnitsProduced { get; private set; }
    public decimal TotalSuppliesCost { get; private set; }
    public decimal CostPerUnit { get; private set; }
    public decimal UnitsSold { get; private set; }
    public string? Notes { get; private set; }
    public BatchStatus Status { get; private set; }
    public IReadOnlyList<RecipeSnapshot> RecipeSnapshot => _recipeSnapshot.AsReadOnly();

    public decimal AvailableUnits => Math.Max(0m, TotalUnitsProduced - UnitsSold);

    private ProductionBatch() { } // EF Core

    public ProductionBatch(
        Guid id,
        Guid businessId,
        string batchCode,
        DateOnly date,
        Guid productId,
        string productName,
        decimal numberOfBatches,
        decimal unitsPerBatch,
        decimal totalUnitsProduced,
        decimal totalSuppliesCost,
        decimal costPerUnit,
        decimal unitsSold = 0m,
        string? notes = null,
        BatchStatus status = BatchStatus.Completado,
        IEnumerable<RecipeSnapshot>? recipeSnapshot = null)
    {
        if (id == Guid.Empty) throw new InvalidInputException(nameof(id), "Id obligatorio.");
        if (businessId == Guid.Empty) throw new InvalidInputException(nameof(businessId), "BusinessId obligatorio.");
        if (string.IsNullOrWhiteSpace(batchCode)) throw new InvalidInputException(nameof(batchCode), "Código de lote obligatorio.");
        if (totalUnitsProduced <= 0m) throw new InvalidInputException(nameof(totalUnitsProduced), "Las unidades producidas deben ser mayores a 0.");
        if (unitsSold < 0m || unitsSold > totalUnitsProduced)
            throw new InvalidInputException(nameof(unitsSold), "Las unidades vendidas no pueden superar lo producido.");

        Id = id;
        BusinessId = businessId;
        BatchCode = batchCode.Trim();
        Date = date;
        ProductId = productId;
        ProductName = productName.Trim();
        NumberOfBatches = Math.Round(numberOfBatches, 4, MidpointRounding.AwayFromZero);
        UnitsPerBatch = Math.Round(unitsPerBatch, 4, MidpointRounding.AwayFromZero);
        TotalUnitsProduced = Math.Round(totalUnitsProduced, 4, MidpointRounding.AwayFromZero);
        TotalSuppliesCost = Math.Round(totalSuppliesCost, 2, MidpointRounding.AwayFromZero);
        CostPerUnit = Math.Round(costPerUnit, 2, MidpointRounding.AwayFromZero);
        UnitsSold = Math.Round(unitsSold, 4, MidpointRounding.AwayFromZero);
        Notes = notes?.Trim();
        Status = UnitsSold >= TotalUnitsProduced ? BatchStatus.Agotado : status;

        if (recipeSnapshot is not null)
            _recipeSnapshot.AddRange(recipeSnapshot);
    }

    public void ConsumeUnits(decimal units)
    {
        if (units <= 0m) throw new InvalidInputException(nameof(units), "Las unidades a consumir deben ser positivas.");
        if (AvailableUnits < units)
            throw new InsufficientStockException(BatchCode, units, AvailableUnits);

        UnitsSold = Math.Round(UnitsSold + units, 4, MidpointRounding.AwayFromZero);
        Status = UnitsSold >= TotalUnitsProduced ? BatchStatus.Agotado : BatchStatus.Completado;
    }

    public void RestoreUnits(decimal units)
    {
        if (units <= 0m) throw new InvalidInputException(nameof(units), "Las unidades a restaurar deben ser positivas.");
        UnitsSold = Math.Max(0m, Math.Round(UnitsSold - units, 4, MidpointRounding.AwayFromZero));
        Status = UnitsSold >= TotalUnitsProduced ? BatchStatus.Agotado : BatchStatus.Completado;
    }
}
