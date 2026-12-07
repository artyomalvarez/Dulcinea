using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Domain.Services;

public sealed record ProductProfitabilityMetrics(
    decimal IngredientsCostSum,
    decimal TotalBatchCost,
    decimal CostPerUnit,
    decimal ProfitPerUnit,
    decimal ProfitMarginPercent,
    decimal MarkupPercent,
    decimal TotalBatchRevenue,
    decimal TotalBatchProfit,
    int BreakevenUnits,
    decimal SuggestedPrice);

public sealed record LossMetrics(
    decimal DirectCostLost,
    decimal PotentialRevenueLost,
    decimal PotentialProfitLost,
    decimal OriginalBatchProfit,
    decimal AdjustedBatchProfit,
    decimal OriginalMarginPercent,
    decimal AdjustedMarginPercent,
    int UnitsToRecoverLoss);

/// <summary>
/// Cálculos puros de costeo de recetas, margen, punto de equilibrio y pérdidas financieras en decimal.
/// </summary>
public static class CostCalculator
{
    public static decimal CalculateIngredientRecipeCost(
        decimal recipeQty,
        UnitOfMeasure recipeUnit,
        decimal purchasePackageQty,
        UnitOfMeasure purchasePackageUnit,
        decimal purchaseCost)
    {
        if (purchaseCost <= 0m || purchasePackageQty <= 0m || recipeQty <= 0m)
            return 0m;

        var pkgBase = UnitOfMeasureExtensions.ConvertToBaseUnit(purchasePackageQty, purchasePackageUnit);
        var recBase = UnitOfMeasureExtensions.ConvertToBaseUnit(recipeQty, recipeUnit);

        if (pkgBase.BaseValue <= 0m) return 0m;

        var costPerBaseUnit = purchaseCost / pkgBase.BaseValue;
        var totalCost = recBase.BaseValue * costPerBaseUnit;

        return Math.Round(totalCost, 2, MidpointRounding.AwayFromZero);
    }

    public static decimal CalculateBatchCost(
        IEnumerable<RecipeIngredient> ingredients,
        decimal otherDirectCosts = 0m)
    {
        var ingredientsSum = ingredients.Sum(i => i.CalculatedCost);
        return Math.Round(ingredientsSum + otherDirectCosts, 2, MidpointRounding.AwayFromZero);
    }

    public static decimal CalculateCostPerUnit(decimal totalBatchCost, decimal batchYieldUnits)
    {
        var safeYield = batchYieldUnits > 0m ? batchYieldUnits : 1m;
        return Math.Round(totalBatchCost / safeYield, 2, MidpointRounding.AwayFromZero);
    }

    public static decimal CalculateProfitPerUnit(decimal sellingPrice, decimal costPerUnit) =>
        Math.Round(sellingPrice - costPerUnit, 2, MidpointRounding.AwayFromZero);

    public static decimal CalculateMargin(decimal sellingPrice, decimal costPerUnit)
    {
        if (sellingPrice <= 0m) return 0m;
        var profit = sellingPrice - costPerUnit;
        return Math.Round((profit / sellingPrice) * 100m, 1, MidpointRounding.AwayFromZero);
    }

    public static decimal CalculateMarkup(decimal sellingPrice, decimal costPerUnit)
    {
        if (costPerUnit <= 0m) return 0m;
        var profit = sellingPrice - costPerUnit;
        return Math.Round((profit / costPerUnit) * 100m, 1, MidpointRounding.AwayFromZero);
    }

    public static decimal CalculateSuggestedPrice(decimal costPerUnit, decimal targetMarginPercent)
    {
        if (costPerUnit <= 0m) return 0m;
        if (targetMarginPercent > 0m && targetMarginPercent < 100m)
        {
            return Math.Round(costPerUnit / (1m - targetMarginPercent / 100m), 2, MidpointRounding.AwayFromZero);
        }
        return Math.Round(costPerUnit * 1.5m, 2, MidpointRounding.AwayFromZero);
    }

    public static int CalculateBreakevenUnits(decimal totalBatchCost, decimal sellingPrice)
    {
        if (sellingPrice <= 0m || totalBatchCost <= 0m) return 0;
        return (int)Math.Ceiling(totalBatchCost / sellingPrice);
    }

    public static ProductProfitabilityMetrics CalculateProductMetrics(Product product)
    {
        var ingredientsCostSum = Math.Round(product.Ingredients.Sum(i => i.CalculatedCost), 2, MidpointRounding.AwayFromZero);
        var totalBatchCost = CalculateBatchCost(product.Ingredients, product.OtherDirectCosts);
        var safeYield = product.BatchYieldUnits > 0m ? product.BatchYieldUnits : 1m;
        var costPerUnit = CalculateCostPerUnit(totalBatchCost, safeYield);
        var profitPerUnit = CalculateProfitPerUnit(product.SellingPrice, costPerUnit);
        var profitMarginPercent = CalculateMargin(product.SellingPrice, costPerUnit);
        var markupPercent = CalculateMarkup(product.SellingPrice, costPerUnit);
        var totalBatchRevenue = Math.Round(product.SellingPrice * safeYield, 2, MidpointRounding.AwayFromZero);
        var totalBatchProfit = Math.Round(profitPerUnit * safeYield, 2, MidpointRounding.AwayFromZero);
        var breakevenUnits = CalculateBreakevenUnits(totalBatchCost, product.SellingPrice);
        var marginTarget = product.SuggestedMarginPercent > 0m ? product.SuggestedMarginPercent : 50m;
        var suggestedPrice = CalculateSuggestedPrice(costPerUnit, marginTarget);

        return new ProductProfitabilityMetrics(
            ingredientsCostSum,
            totalBatchCost,
            costPerUnit,
            profitPerUnit,
            profitMarginPercent,
            markupPercent,
            totalBatchRevenue,
            totalBatchProfit,
            breakevenUnits,
            suggestedPrice);
    }

    public static LossMetrics CalculateLossMetrics(Product product, decimal damagedUnits)
    {
        var metrics = CalculateProductMetrics(product);
        var safeYield = product.BatchYieldUnits > 0m ? product.BatchYieldUnits : 1m;
        var safeDamaged = Math.Clamp(damagedUnits, 0m, safeYield);

        var directCostLost = Math.Round(metrics.CostPerUnit * safeDamaged, 2, MidpointRounding.AwayFromZero);
        var potentialRevenueLost = Math.Round(product.SellingPrice * safeDamaged, 2, MidpointRounding.AwayFromZero);
        var potentialProfitLost = Math.Round(metrics.ProfitPerUnit * safeDamaged, 2, MidpointRounding.AwayFromZero);

        var validUnits = Math.Max(0m, safeYield - safeDamaged);
        var actualRevenue = Math.Round(validUnits * product.SellingPrice, 2, MidpointRounding.AwayFromZero);
        var adjustedBatchProfit = Math.Round(actualRevenue - metrics.TotalBatchCost, 2, MidpointRounding.AwayFromZero);

        var originalMarginPercent = metrics.ProfitMarginPercent;
        var adjustedMarginPercent = actualRevenue > 0m
            ? Math.Round((adjustedBatchProfit / actualRevenue) * 100m, 1, MidpointRounding.AwayFromZero)
            : -100m;

        var unitsToRecoverLoss = metrics.ProfitPerUnit > 0m
            ? (int)Math.Ceiling(directCostLost / metrics.ProfitPerUnit)
            : 0;

        return new LossMetrics(
            directCostLost,
            potentialRevenueLost,
            potentialProfitLost,
            metrics.TotalBatchProfit,
            adjustedBatchProfit,
            originalMarginPercent,
            adjustedMarginPercent,
            unitsToRecoverLoss);
    }
}
