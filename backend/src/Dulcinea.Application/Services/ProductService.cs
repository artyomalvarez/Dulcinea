using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.Services;

namespace Dulcinea.Application.Services;

public sealed class ProductService(
    ICurrentBusiness currentBusiness,
    IProductRepository productRepository,
    IIngredientRepository ingredientRepository,
    IUnitOfWork unitOfWork) : IProductUseCase
{
    public Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken ct = default) =>
        productRepository.GetAllAsync(ct);

    public async Task<Product> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await productRepository.GetByIdAsync(id, ct) ?? throw new NotFoundException("Producto", id.ToString());

    public async Task<Product> CreateAsync(UpsertProductInput input, CancellationToken ct = default)
    {
        var recipe = await BuildRecipeAsync(input.Ingredients, ct);
        var product = new Product(
            Guid.NewGuid(),
            currentBusiness.BusinessId,
            input.Name,
            input.Category,
            recipe,
            input.OtherDirectCosts,
            input.BatchYieldUnits,
            input.YieldUnitName,
            input.SuggestedMarginPercent,
            input.SellingPrice,
            input.Description,
            input.Notes,
            input.ImageUrl);

        await productRepository.AddAsync(product, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return product;
    }

    public async Task<Product> UpdateAsync(Guid id, UpsertProductInput input, CancellationToken ct = default)
    {
        var existing = await GetByIdAsync(id, ct);
        var recipe = await BuildRecipeAsync(input.Ingredients, ct);

        existing.UpdateRecipe(
            input.Name,
            input.Category,
            recipe,
            input.OtherDirectCosts,
            input.BatchYieldUnits,
            input.YieldUnitName,
            input.SuggestedMarginPercent,
            input.SellingPrice,
            input.Description,
            input.Notes,
            input.ImageUrl);

        await productRepository.UpdateAsync(existing, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return existing;
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var existing = await GetByIdAsync(id, ct);
        await productRepository.DeleteAsync(existing, ct);
        await unitOfWork.SaveChangesAsync(ct);
    }

    private async Task<IReadOnlyList<RecipeIngredient>> BuildRecipeAsync(
        IReadOnlyList<RecipeIngredientInput> inputs,
        CancellationToken ct)
    {
        if (inputs.Count == 0)
            return [];

        var ingredientIds = inputs.Select(i => i.IngredientId).Distinct().ToList();
        var ingredients = await ingredientRepository.GetByIdsAsync(ingredientIds, ct);
        var byId = ingredients.ToDictionary(i => i.Id);

        var recipe = new List<RecipeIngredient>(inputs.Count);
        foreach (var item in inputs)
        {
            if (!byId.TryGetValue(item.IngredientId, out var ing))
                throw new NotFoundException("Insumo", item.IngredientId.ToString());

            var cost = CostCalculator.CalculateIngredientRecipeCost(
                item.Quantity,
                item.RecipeUnit,
                ing.PurchasePackageQuantity,
                ing.PurchasePackageUnit,
                ing.PurchaseCost);

            recipe.Add(new RecipeIngredient(ing.Id, ing.Name, item.Quantity, item.RecipeUnit, cost));
        }

        return recipe;
    }
}
