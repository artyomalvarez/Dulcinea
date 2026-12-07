using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Application.Services;

public sealed class IngredientService(
    ICurrentBusiness currentBusiness,
    IIngredientRepository repository,
    IInventoryLedger ledger,
    IUnitOfWork unitOfWork,
    IClock clock) : IIngredientUseCase
{
    public Task<IReadOnlyList<Ingredient>> GetAllAsync(CancellationToken ct = default) =>
        repository.GetAllAsync(ct);

    public async Task<Ingredient> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await repository.GetByIdAsync(id, ct) ?? throw new NotFoundException("Insumo", id.ToString());

    public async Task<Ingredient> CreateAsync(CreateIngredientInput input, CancellationToken ct = default)
    {
        var businessId = currentBusiness.BusinessId;
        var ingredient = new Ingredient(
            Guid.NewGuid(),
            businessId,
            input.Name,
            input.Category,
            input.PurchasePackageQuantity,
            input.PurchasePackageUnit,
            input.PurchaseCost,
            input.InitialStock,
            input.MinStockAlert,
            input.Notes);

        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            await repository.AddAsync(ingredient, token);

            if (ingredient.CurrentStock > 0m)
            {
                await ledger.AppendAsync(new InventoryMovement(
                    Guid.NewGuid(),
                    businessId,
                    MovementType.Entry,
                    clock.Today,
                    clock.UtcNow,
                    ingredient.CurrentStock,
                    ingredient.PurchasePackageUnit.ToCode(),
                    ingredientId: ingredient.Id,
                    unitCost: ingredient.PurchaseCost,
                    notes: $"Stock inicial: {ingredient.Name}"), token);
            }

            await unitOfWork.SaveChangesAsync(token);
            return ingredient;
        }, ct);
    }

    public async Task<Ingredient> UpdateAsync(Guid id, UpdateIngredientInput input, CancellationToken ct = default)
    {
        var ingredient = await GetByIdAsync(id, ct);
        ingredient.UpdateDetails(
            input.Name,
            input.Category,
            input.PurchasePackageQuantity,
            input.PurchasePackageUnit,
            input.PurchaseCost,
            input.MinStockAlert,
            input.Notes);

        await repository.UpdateAsync(ingredient, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return ingredient;
    }

    public async Task<Ingredient> AdjustStockAsync(Guid id, AdjustIngredientStockInput input, CancellationToken ct = default)
    {
        if (input.DeltaQuantity == 0m)
            throw new InvalidInputException(nameof(input.DeltaQuantity), "El ajuste no puede ser 0.");

        var businessId = currentBusiness.BusinessId;

        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var ingredient = await repository.GetByIdAsync(id, token)
                ?? throw new NotFoundException("Insumo", id.ToString());

            if (input.DeltaQuantity > 0m)
                ingredient.AddStock(input.DeltaQuantity);
            else
                ingredient.DeductStock(Math.Abs(input.DeltaQuantity));

            await repository.UpdateAsync(ingredient, token);

            var movementType = input.DeltaQuantity > 0m ? MovementType.Entry : MovementType.Adjustment;
            await ledger.AppendAsync(new InventoryMovement(
                Guid.NewGuid(),
                businessId,
                movementType,
                clock.Today,
                clock.UtcNow,
                Math.Abs(input.DeltaQuantity),
                ingredient.PurchasePackageUnit.ToCode(),
                ingredientId: ingredient.Id,
                notes: string.IsNullOrWhiteSpace(input.Notes)
                    ? $"Ajuste manual ({input.DeltaQuantity:+0.####;-0.####})"
                    : input.Notes), token);

            await unitOfWork.SaveChangesAsync(token);
            return ingredient;
        }, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var ingredient = await GetByIdAsync(id, ct);
        await repository.DeleteAsync(ingredient, ct);
        await unitOfWork.SaveChangesAsync(ct);
    }

    public Task<IReadOnlyList<InventoryMovement>> GetMovementsAsync(Guid? ingredientId = null, CancellationToken ct = default) =>
        ledger.GetMovementsAsync(ingredientId, ct);
}
