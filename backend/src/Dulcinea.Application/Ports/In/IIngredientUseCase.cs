using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Application.Ports.In;

public sealed record CreateIngredientInput(
    string Name,
    string Category,
    decimal PurchasePackageQuantity,
    UnitOfMeasure PurchasePackageUnit,
    decimal PurchaseCost,
    decimal InitialStock = 0m,
    decimal MinStockAlert = 0m,
    string? Notes = null);

public sealed record UpdateIngredientInput(
    string Name,
    string Category,
    decimal PurchasePackageQuantity,
    UnitOfMeasure PurchasePackageUnit,
    decimal PurchaseCost,
    decimal MinStockAlert,
    string? Notes = null);

public sealed record AdjustIngredientStockInput(
    decimal DeltaQuantity,
    string? Notes = null);

public interface IIngredientUseCase
{
    Task<IReadOnlyList<Ingredient>> GetAllAsync(CancellationToken ct = default);
    Task<Ingredient> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<Ingredient> CreateAsync(CreateIngredientInput input, CancellationToken ct = default);
    Task<Ingredient> UpdateAsync(Guid id, UpdateIngredientInput input, CancellationToken ct = default);
    Task<Ingredient> AdjustStockAsync(Guid id, AdjustIngredientStockInput input, CancellationToken ct = default);
    Task DeleteAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<InventoryMovement>> GetMovementsAsync(Guid? ingredientId = null, CancellationToken ct = default);
}
