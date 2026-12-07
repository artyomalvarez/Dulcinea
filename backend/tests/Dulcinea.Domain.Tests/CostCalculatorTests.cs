using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Services;

namespace Dulcinea.Domain.Tests;

public sealed class CostCalculatorTests
{
    [Fact]
    public void Calculates_Ingredient_Cost_Across_Mass_Units()
    {
        // 1 kg de harina cuesta $4000 -> 250 g cuestan $1000
        var cost = CostCalculator.CalculateIngredientRecipeCost(
            recipeQty: 250m,
            recipeUnit: UnitOfMeasure.G,
            purchasePackageQty: 1m,
            purchasePackageUnit: UnitOfMeasure.Kg,
            purchaseCost: 4000m);

        Assert.Equal(1000m, cost);
    }

    [Fact]
    public void Calculates_Product_Metrics_And_Breakeven()
    {
        var product = new Product(
            id: Guid.NewGuid(),
            businessId: Guid.NewGuid(),
            name: "Galletas Chispas",
            category: "Galletas",
            ingredients:
            [
                new RecipeIngredient(Guid.NewGuid(), "Harina", 500m, UnitOfMeasure.G, 2000m),
                new RecipeIngredient(Guid.NewGuid(), "Chocolate", 200m, UnitOfMeasure.G, 4000m)
            ],
            otherDirectCosts: 1500m,
            batchYieldUnits: 15m,
            yieldUnitName: "galletas",
            suggestedMarginPercent: 50m,
            sellingPrice: 1000m);

        var metrics = CostCalculator.CalculateProductMetrics(product);

        Assert.Equal(6000m, metrics.IngredientsCostSum);
        Assert.Equal(7500m, metrics.TotalBatchCost);
        Assert.Equal(500m, metrics.CostPerUnit);
        Assert.Equal(500m, metrics.ProfitPerUnit);
        Assert.Equal(50m, metrics.ProfitMarginPercent);
        Assert.Equal(100m, metrics.MarkupPercent);
        Assert.Equal(15000m, metrics.TotalBatchRevenue);
        Assert.Equal(7500m, metrics.TotalBatchProfit);
        Assert.Equal(8, metrics.BreakevenUnits);
        Assert.Equal(1000m, metrics.SuggestedPrice);
    }
}
