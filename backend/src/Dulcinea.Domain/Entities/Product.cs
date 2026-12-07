using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Entities;

public sealed record RecipeIngredient(
    Guid IngredientId,
    string Name,
    decimal Quantity,
    UnitOfMeasure RecipeUnit,
    decimal CalculatedCost);

public sealed class Product
{
    private readonly List<RecipeIngredient> _ingredients = [];

    public Guid Id { get; private set; }
    public Guid BusinessId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Category { get; private set; } = "Pasteles";
    public string? Description { get; private set; }
    public IReadOnlyList<RecipeIngredient> Ingredients => _ingredients.AsReadOnly();
    public decimal OtherDirectCosts { get; private set; }
    public decimal BatchYieldUnits { get; private set; }
    public string YieldUnitName { get; private set; } = "unidades";
    public decimal SuggestedMarginPercent { get; private set; }
    public decimal SellingPrice { get; private set; }
    public string? Notes { get; private set; }
    public string? ImageUrl { get; private set; }

    private Product() { } // EF Core

    public Product(
        Guid id,
        Guid businessId,
        string name,
        string category,
        IEnumerable<RecipeIngredient> ingredients,
        decimal otherDirectCosts,
        decimal batchYieldUnits,
        string yieldUnitName,
        decimal suggestedMarginPercent,
        decimal sellingPrice,
        string? description = null,
        string? notes = null,
        string? imageUrl = null)
    {
        if (id == Guid.Empty) throw new InvalidInputException(nameof(id), "Id obligatorio.");
        if (businessId == Guid.Empty) throw new InvalidInputException(nameof(businessId), "BusinessId obligatorio.");
        if (string.IsNullOrWhiteSpace(name)) throw new InvalidInputException(nameof(name), "El nombre del producto es obligatorio.");
        if (batchYieldUnits <= 0m) throw new InvalidInputException(nameof(batchYieldUnits), "El rendimiento debe ser mayor a 0.");
        if (otherDirectCosts < 0m) throw new InvalidInputException(nameof(otherDirectCosts), "Los costos directos no pueden ser negativos.");
        if (sellingPrice < 0m) throw new InvalidInputException(nameof(sellingPrice), "El precio de venta no puede ser negativo.");

        Id = id;
        BusinessId = businessId;
        Name = name.Trim();
        Category = string.IsNullOrWhiteSpace(category) ? "Pasteles" : category.Trim();
        Description = description?.Trim();
        _ingredients.AddRange(ingredients);
        OtherDirectCosts = Math.Round(otherDirectCosts, 2, MidpointRounding.AwayFromZero);
        BatchYieldUnits = Math.Round(batchYieldUnits, 4, MidpointRounding.AwayFromZero);
        YieldUnitName = string.IsNullOrWhiteSpace(yieldUnitName) ? "unidades" : yieldUnitName.Trim();
        SuggestedMarginPercent = Math.Clamp(suggestedMarginPercent, 0m, 99.9m);
        SellingPrice = Math.Round(sellingPrice, 2, MidpointRounding.AwayFromZero);
        Notes = notes?.Trim();
        ImageUrl = imageUrl?.Trim();
    }

    public void UpdateRecipe(
        string name,
        string category,
        IEnumerable<RecipeIngredient> ingredients,
        decimal otherDirectCosts,
        decimal batchYieldUnits,
        string yieldUnitName,
        decimal suggestedMarginPercent,
        decimal sellingPrice,
        string? description,
        string? notes,
        string? imageUrl)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new InvalidInputException(nameof(name), "El nombre del producto es obligatorio.");
        if (batchYieldUnits <= 0m) throw new InvalidInputException(nameof(batchYieldUnits), "El rendimiento debe ser mayor a 0.");
        if (otherDirectCosts < 0m) throw new InvalidInputException(nameof(otherDirectCosts), "Los costos directos no pueden ser negativos.");
        if (sellingPrice < 0m) throw new InvalidInputException(nameof(sellingPrice), "El precio de venta no puede ser negativo.");

        Name = name.Trim();
        Category = string.IsNullOrWhiteSpace(category) ? "Pasteles" : category.Trim();
        Description = description?.Trim();
        _ingredients.Clear();
        _ingredients.AddRange(ingredients);
        OtherDirectCosts = Math.Round(otherDirectCosts, 2, MidpointRounding.AwayFromZero);
        BatchYieldUnits = Math.Round(batchYieldUnits, 4, MidpointRounding.AwayFromZero);
        YieldUnitName = string.IsNullOrWhiteSpace(yieldUnitName) ? "unidades" : yieldUnitName.Trim();
        SuggestedMarginPercent = Math.Clamp(suggestedMarginPercent, 0m, 99.9m);
        SellingPrice = Math.Round(sellingPrice, 2, MidpointRounding.AwayFromZero);
        Notes = notes?.Trim();
        ImageUrl = imageUrl?.Trim();
    }
}
