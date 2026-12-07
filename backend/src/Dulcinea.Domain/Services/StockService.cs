using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Domain.Services;

public sealed record ShoppingListItem(
    Ingredient Ingredient,
    decimal CurrentStock,
    decimal MinStockAlert,
    decimal Deficit,
    int PackagesNeeded,
    decimal EstimatedCost,
    int PercentOfMin);

public sealed record ShoppingListSummary(
    IReadOnlyList<ShoppingListItem> Items,
    decimal TotalEstimatedRestockCost);

/// <summary>
/// Cálculos de conversión de unidades para insumos, reposición y consumo/reversión por lote.
/// </summary>
public static class StockService
{
    public static bool IsLowStock(Ingredient ingredient) =>
        ingredient.MinStockAlert > 0m && ingredient.CurrentStock <= ingredient.MinStockAlert;

    public static decimal CalculateDeficit(Ingredient ingredient)
    {
        if (ingredient.MinStockAlert <= 0m) return 0m;
        return Math.Max(0m, Math.Round(ingredient.MinStockAlert - ingredient.CurrentStock, 4, MidpointRounding.AwayFromZero));
    }

    public static int CalculatePackagesNeeded(Ingredient ingredient)
    {
        var deficit = CalculateDeficit(ingredient);
        if (deficit <= 0m) return 0;
        var pkgQty = ingredient.PurchasePackageQuantity > 0m ? ingredient.PurchasePackageQuantity : 1m;
        return (int)Math.Ceiling(deficit / pkgQty);
    }

    public static ShoppingListSummary BuildShoppingList(IEnumerable<Ingredient> ingredients)
    {
        var items = new List<ShoppingListItem>();

        foreach (var ing in ingredients.Where(IsLowStock))
        {
            var deficit = CalculateDeficit(ing);
            var pkgQty = ing.PurchasePackageQuantity > 0m ? ing.PurchasePackageQuantity : 1m;
            var packagesNeeded = (int)Math.Ceiling(deficit / pkgQty);
            var estimatedCost = Math.Round(packagesNeeded * ing.PurchaseCost, 2, MidpointRounding.AwayFromZero);
            var percentOfMin = ing.MinStockAlert > 0m
                ? (int)Math.Min(100m, Math.Round((ing.CurrentStock / ing.MinStockAlert) * 100m, 0, MidpointRounding.AwayFromZero))
                : 0;

            items.Add(new ShoppingListItem(
                ing,
                ing.CurrentStock,
                ing.MinStockAlert,
                deficit,
                packagesNeeded,
                estimatedCost,
                percentOfMin));
        }

        var totalCost = Math.Round(items.Sum(i => i.EstimatedCost), 2, MidpointRounding.AwayFromZero);
        return new ShoppingListSummary(items, totalCost);
    }

    public static decimal ConvertQuantityToTargetUnit(
        decimal quantity,
        UnitOfMeasure fromUnit,
        UnitOfMeasure toUnit) => Quantity.Of(quantity, fromUnit).To(toUnit);

    /// <summary>
    /// Valida existencias suficientes y descuenta los insumos según el factor del lote,
    /// devolviendo los snapshots inmutables consumidos.
    /// </summary>
    public static IReadOnlyList<RecipeSnapshot> DeductIngredientsForBatch(
        Product product,
        decimal totalUnitsProduced,
        IReadOnlyCollection<Ingredient> ingredients)
    {
        if (product.Ingredients.Count == 0 || totalUnitsProduced <= 0m)
            return [];

        var scaleFactor = product.BatchYieldUnits > 0m
            ? totalUnitsProduced / product.BatchYieldUnits
            : 1m;

        var ingredientMap = ingredients.ToDictionary(i => i.Id);
        var snapshots = new List<RecipeSnapshot>();

        // 1. Calcular y validar todos los consumos primero para no dejar deducciones parciales
        var plannedDeductions = new Dictionary<Guid, decimal>();
        foreach (var rec in product.Ingredients)
        {
            if (!ingredientMap.TryGetValue(rec.IngredientId, out var ing)) continue;

            var scaledRecipeQty = Math.Round(rec.Quantity * scaleFactor, 4, MidpointRounding.AwayFromZero);
            var convertedToPurchase = ConvertQuantityToTargetUnit(
                scaledRecipeQty,
                rec.RecipeUnit,
                ing.PurchasePackageUnit);

            if (convertedToPurchase <= 0m) continue;

            plannedDeductions.TryGetValue(ing.Id, out var acc);
            plannedDeductions[ing.Id] = acc + convertedToPurchase;

            var scaledCost = Math.Round(rec.CalculatedCost * scaleFactor, 2, MidpointRounding.AwayFromZero);
            snapshots.Add(new RecipeSnapshot(
                ing.Id,
                rec.Name,
                scaledRecipeQty,
                rec.RecipeUnit,
                convertedToPurchase,
                ing.PurchasePackageUnit,
                scaledCost));
        }

        foreach (var (ingId, requiredQty) in plannedDeductions)
        {
            var ing = ingredientMap[ingId];
            if (ing.CurrentStock < requiredQty)
            {
                throw new InsufficientStockException(ing.Name, requiredQty, ing.CurrentStock);
            }
        }

        // 2. Aplicar deducciones una vez todo validado
        foreach (var (ingId, requiredQty) in plannedDeductions)
        {
            ingredientMap[ingId].DeductStock(requiredQty);
        }

        return snapshots;
    }

    /// <summary>
    /// Restaura exactamente los insumos usando el RecipeSnapshot guardado en el lote.
    /// </summary>
    public static void RestoreIngredientsFromSnapshot(
        ProductionBatch batch,
        IReadOnlyCollection<Ingredient> ingredients)
    {
        var ingredientMap = ingredients.ToDictionary(i => i.Id);

        foreach (var snap in batch.RecipeSnapshot)
        {
            if (snap.DeductedInPurchaseUnit > 0m && ingredientMap.TryGetValue(snap.IngredientId, out var ing))
            {
                ing.AddStock(snap.DeductedInPurchaseUnit);
            }
        }
    }
}
