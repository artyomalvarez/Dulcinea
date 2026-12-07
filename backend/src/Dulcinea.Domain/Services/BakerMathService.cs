using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Domain.Services;

public sealed record ScaledIngredientItem(
    Guid IngredientId,
    string Name,
    decimal OriginalQuantity,
    decimal ScaledQuantity,
    UnitOfMeasure Unit,
    decimal OriginalCost,
    decimal ScaledCost,
    bool IsEgg,
    int? EggWeightEquivalentGrams);

public sealed record BakerPercentageItem(
    string Name,
    decimal WeightGrams,
    decimal Percentage,
    bool IsFlour,
    string Category);

public sealed record BakerFormulaSummary(
    decimal FlourTotalWeightGrams,
    decimal TotalDoughWeightGrams,
    decimal TotalPercentage,
    decimal HydrationPercent,
    decimal SaltPercent,
    decimal FatPercent,
    decimal SugarPercent,
    IReadOnlyList<BakerPercentageItem> Items);

public sealed record BakingYieldResult(
    decimal RawDoughWeightGrams,
    decimal BakeLossPercent,
    decimal BakedWeightGrams,
    decimal PortionWeightGrams,
    int RealPortions,
    decimal WasteGrams);

/// <summary>
/// Cálculos profesionales de panadería y pastelería:
/// Factor de conversión, Porcentaje de panadero (Harina = 100%) y Rendimiento con merma de horneado.
/// </summary>
public static class BakerMathService
{
    public static decimal CalculateFactor(decimal originalYield, decimal targetYield)
    {
        if (originalYield <= 0m) return 1m;
        return Math.Round(targetYield / originalYield, 3, MidpointRounding.AwayFromZero);
    }

    public static IReadOnlyList<ScaledIngredientItem> ScaleIngredients(
        IEnumerable<RecipeIngredient> ingredients,
        decimal factor)
    {
        var f = factor > 0m ? factor : 1m;

        return ingredients.Select(ing =>
        {
            var isEgg = ing.RecipeUnit is UnitOfMeasure.Pza or UnitOfMeasure.Docena
                        || ing.Name.Contains("huevo", StringComparison.OrdinalIgnoreCase);

            var scaledQty = Math.Round(ing.Quantity * f, 2, MidpointRounding.AwayFromZero);
            var scaledCost = Math.Round(ing.CalculatedCost * f, 2, MidpointRounding.AwayFromZero);
            int? eggGrams = isEgg ? (int)Math.Round(scaledQty * 50m, 0, MidpointRounding.AwayFromZero) : null;

            return new ScaledIngredientItem(
                ing.IngredientId,
                ing.Name,
                ing.Quantity,
                scaledQty,
                ing.RecipeUnit,
                ing.CalculatedCost,
                scaledCost,
                isEgg,
                eggGrams);
        }).ToList();
    }

    public static BakerFormulaSummary CalculateBakersFormula(
        IReadOnlyCollection<(string Name, decimal QuantityGrams)> ingredients)
    {
        if (ingredients.Count == 0)
            return new BakerFormulaSummary(0m, 0m, 0m, 0m, 0m, 0m, 0m, []);

        static bool IsFlourName(string n)
        {
            var lower = n.ToLowerInvariant();
            return lower.Contains("harina") || lower.Contains("semola") || lower.Contains("sémola")
                || lower.Contains("almidon") || lower.Contains("almidón") || lower.Contains("fécula") || lower.Contains("fecula");
        }

        static bool IsLiquidName(string n)
        {
            var lower = n.ToLowerInvariant();
            return lower.Contains("agua") || lower.Contains("leche") || lower.Contains("suero")
                || lower.Contains("cerveza") || lower.Contains("jugo");
        }

        var flourTotal = ingredients.Where(i => IsFlourName(i.Name)).Sum(i => i.QuantityGrams);
        if (flourTotal <= 0m)
        {
            var first = ingredients.First().QuantityGrams;
            flourTotal = first > 0m ? first : 100m;
        }

        decimal totalDough = 0m, totalWater = 0m, totalSalt = 0m, totalFat = 0m, totalSugar = 0m;
        var items = new List<BakerPercentageItem>();
        var idx = 0;

        foreach (var ing in ingredients)
        {
            var isFlour = IsFlourName(ing.Name) || (idx == 0 && Math.Abs(flourTotal - ing.QuantityGrams) < 0.0001m);
            var pct = flourTotal > 0m ? Math.Round((ing.QuantityGrams / flourTotal) * 100m, 1, MidpointRounding.AwayFromZero) : 0m;
            totalDough += ing.QuantityGrams;

            var lower = ing.Name.ToLowerInvariant();
            string category = "otro";
            if (isFlour) category = "harina";
            else if (IsLiquidName(ing.Name)) { category = "liquido"; totalWater += ing.QuantityGrams; }
            else if (lower.Contains("sal")) { category = "sal"; totalSalt += ing.QuantityGrams; }
            else if (lower.Contains("levadura") || lower.Contains("masa madre")) category = "levadura";
            else if (lower.Contains("mantequilla") || lower.Contains("aceite") || lower.Contains("manteca") || lower.Contains("grasa")) { category = "grasa"; totalFat += ing.QuantityGrams; }
            else if (lower.Contains("azúcar") || lower.Contains("azucar") || lower.Contains("miel") || lower.Contains("panela")) { category = "azucar"; totalSugar += ing.QuantityGrams; }

            items.Add(new BakerPercentageItem(ing.Name, Math.Round(ing.QuantityGrams, 1, MidpointRounding.AwayFromZero), pct, isFlour, category));
            idx++;
        }

        var totalPct = Math.Round(items.Sum(i => i.Percentage), 1, MidpointRounding.AwayFromZero);
        return new BakerFormulaSummary(
            Math.Round(flourTotal, 1, MidpointRounding.AwayFromZero),
            Math.Round(totalDough, 1, MidpointRounding.AwayFromZero),
            totalPct,
            flourTotal > 0m ? Math.Round((totalWater / flourTotal) * 100m, 1, MidpointRounding.AwayFromZero) : 0m,
            flourTotal > 0m ? Math.Round((totalSalt / flourTotal) * 100m, 1, MidpointRounding.AwayFromZero) : 0m,
            flourTotal > 0m ? Math.Round((totalFat / flourTotal) * 100m, 1, MidpointRounding.AwayFromZero) : 0m,
            flourTotal > 0m ? Math.Round((totalSugar / flourTotal) * 100m, 1, MidpointRounding.AwayFromZero) : 0m,
            items);
    }

    public static BakingYieldResult CalculateBakingYield(
        decimal rawDoughWeightGrams,
        decimal bakeLossPercent,
        decimal portionWeightGrams)
    {
        var safeLoss = Math.Clamp(bakeLossPercent, 0m, 95m);
        var bakedWeight = Math.Round(rawDoughWeightGrams * (1m - safeLoss / 100m), 1, MidpointRounding.AwayFromZero);
        var wasteGrams = Math.Round(rawDoughWeightGrams - bakedWeight, 1, MidpointRounding.AwayFromZero);
        var safePortion = portionWeightGrams > 0m ? portionWeightGrams : 1m;
        var realPortions = (int)Math.Floor(bakedWeight / safePortion);

        return new BakingYieldResult(
            rawDoughWeightGrams,
            safeLoss,
            bakedWeight,
            safePortion,
            realPortions,
            wasteGrams);
    }
}
