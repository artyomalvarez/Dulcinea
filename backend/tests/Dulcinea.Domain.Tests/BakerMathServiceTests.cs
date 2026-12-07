using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Services;

namespace Dulcinea.Domain.Tests;

public sealed class BakerMathServiceTests
{
    [Fact]
    public void Muffins_12_To_30_Yields_Factor_2_5_And_Egg_Gram_Equivalents()
    {
        var factor = BakerMathService.CalculateFactor(12m, 30m);
        Assert.Equal(2.5m, factor);

        var items = BakerMathService.ScaleIngredients(
            [
                new RecipeIngredient(Guid.NewGuid(), "Harina", 250m, UnitOfMeasure.G, 2m),
                new RecipeIngredient(Guid.NewGuid(), "Huevos", 2m, UnitOfMeasure.Pza, 1m)
            ],
            factor);

        Assert.Equal(625m, items[0].ScaledQuantity);
        Assert.Equal(5m, items[1].ScaledQuantity);
        Assert.True(items[1].IsEgg);
        Assert.Equal(250, items[1].EggWeightEquivalentGrams);
    }

    [Fact]
    public void Bakers_Formula_Computes_100_Percent_Flour_And_Hydration()
    {
        var summary = BakerMathService.CalculateBakersFormula(
            [
                ("Harina de fuerza", 500m),
                ("Agua", 325m),
                ("Sal", 10m),
                ("Levadura", 5m)
            ]);

        Assert.Equal(500m, summary.FlourTotalWeightGrams);
        Assert.Equal(65m, summary.HydrationPercent);
        Assert.Equal(2m, summary.SaltPercent);
        Assert.Equal(100m, summary.Items[0].Percentage);
    }

    [Fact]
    public void Baking_Yield_Computes_Evaporation_Loss_And_Portions()
    {
        var result = BakerMathService.CalculateBakingYield(
            rawDoughWeightGrams: 1000m,
            bakeLossPercent: 10m,
            portionWeightGrams: 90m);

        Assert.Equal(900m, result.BakedWeightGrams);
        Assert.Equal(100m, result.WasteGrams);
        Assert.Equal(10, result.RealPortions);
    }
}
