using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.Services;

namespace Dulcinea.Domain.Tests;

public sealed class StockServiceTests
{
    [Fact]
    public void Deducts_Ingredients_On_Bake_And_Restores_From_Snapshot()
    {
        var businessId = Guid.NewGuid();
        var flour = new Ingredient(Guid.NewGuid(), businessId, "Harina", "Harinas y Polvos", 1m, UnitOfMeasure.Kg, 4m, currentStock: 5m, minStockAlert: 1m);
        var eggs = new Ingredient(Guid.NewGuid(), businessId, "Huevos", "Huevos", 12m, UnitOfMeasure.Pza, 6m, currentStock: 24m, minStockAlert: 6m);

        var product = new Product(
            Guid.NewGuid(),
            businessId,
            "Muffins",
            "Cupcakes",
            [
                new RecipeIngredient(flour.Id, "Harina", 250m, UnitOfMeasure.G, 1m),
                new RecipeIngredient(eggs.Id, "Huevos", 2m, UnitOfMeasure.Pza, 1m)
            ],
            otherDirectCosts: 1m,
            batchYieldUnits: 12m,
            yieldUnitName: "muffins",
            suggestedMarginPercent: 50m,
            sellingPrice: 3m);

        var snapshots = StockService.DeductIngredientsForBatch(product, totalUnitsProduced: 30m, [flour, eggs]);

        // Factor = 30 / 12 = 2.5 -> 250g*2.5 = 625g = 0.625kg; 2*2.5 = 5 huevos
        Assert.Equal(4.375m, flour.CurrentStock);
        Assert.Equal(19m, eggs.CurrentStock);
        Assert.Equal(2, snapshots.Count);

        var batch = new ProductionBatch(
            Guid.NewGuid(), businessId, "LOTE-001", new DateOnly(2026, 12, 1),
            product.Id, product.Name, 2.5m, 12m, 30m, 7.5m, 0.25m,
            recipeSnapshot: snapshots);

        StockService.RestoreIngredientsFromSnapshot(batch, [flour, eggs]);

        Assert.Equal(5m, flour.CurrentStock);
        Assert.Equal(24m, eggs.CurrentStock);
    }

    [Fact]
    public void Atomic_Validation_Prevents_Partial_Ingredient_Deduction()
    {
        var businessId = Guid.NewGuid();
        var flour = new Ingredient(Guid.NewGuid(), businessId, "Harina", "Harinas y Polvos", 1m, UnitOfMeasure.Kg, 4m, currentStock: 5m);
        var vanilla = new Ingredient(Guid.NewGuid(), businessId, "Vainilla", "Esencias, Frutas y Sabores", 100m, UnitOfMeasure.Ml, 5m, currentStock: 5m); // insuficiente

        var product = new Product(
            Guid.NewGuid(),
            businessId,
            "Torta",
            "Pasteles",
            [
                new RecipeIngredient(flour.Id, "Harina", 500m, UnitOfMeasure.G, 2m),
                new RecipeIngredient(vanilla.Id, "Vainilla", 20m, UnitOfMeasure.Ml, 1m)
            ],
            0m, 10m, "porciones", 50m, 10m);

        Assert.Throws<InsufficientStockException>(() =>
            StockService.DeductIngredientsForBatch(product, 10m, [flour, vanilla]));

        // La harina no debió tocarse porque falló la vainilla
        Assert.Equal(5m, flour.CurrentStock);
        Assert.Equal(5m, vanilla.CurrentStock);
    }
}
