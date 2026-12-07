using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Application.Ports.In;

public sealed record RecipeIngredientInput(
    Guid IngredientId,
    decimal Quantity,
    UnitOfMeasure RecipeUnit);

public sealed record UpsertProductInput(
    string Name,
    string Category,
    IReadOnlyList<RecipeIngredientInput> Ingredients,
    decimal OtherDirectCosts,
    decimal BatchYieldUnits,
    string YieldUnitName,
    decimal SuggestedMarginPercent,
    decimal SellingPrice,
    string? Description = null,
    string? Notes = null,
    string? ImageUrl = null);

public interface IProductUseCase
{
    Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken ct = default);
    Task<Product> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Product> CreateAsync(UpsertProductInput input, CancellationToken ct = default);
    Task<Product> UpdateAsync(Guid id, UpsertProductInput input, CancellationToken ct = default);
    Task DeleteAsync(Guid id, CancellationToken ct = default);
}
