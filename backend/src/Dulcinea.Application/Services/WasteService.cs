using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Application.Services;

public sealed class WasteService(
    ICurrentBusiness currentBusiness,
    IWasteRepository wasteRepository,
    IIngredientRepository ingredientRepository,
    IProductionBatchRepository batchRepository,
    IInventoryLedger ledger,
    IUnitOfWork unitOfWork,
    IClock clock) : IWasteUseCase
{
    public Task<IReadOnlyList<WasteRecord>> GetAllAsync(CancellationToken ct = default) =>
        wasteRepository.GetAllAsync(ct);

    public async Task<WasteRecord> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await wasteRepository.GetByIdAsync(id, ct) ?? throw new NotFoundException("Merma", id.ToString());

    public async Task<WasteRecord> RegisterAsync(RegisterWasteInput input, CancellationToken ct = default)
    {
        if (input.Quantity <= 0m)
            throw new InvalidInputException(nameof(input.Quantity), "La cantidad de merma debe ser mayor a 0.");

        var businessId = currentBusiness.BusinessId;
        var wasteDate = input.Date ?? clock.Today;

        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            string itemName = string.IsNullOrWhiteSpace(input.ItemName) ? "Merma" : input.ItemName.Trim();
            string unitCode = string.IsNullOrWhiteSpace(input.Unit) ? "pza" : input.Unit.Trim();
            decimal directCostLost = 0m;
            decimal potentialRevenueLost = 0m;
            Guid? ingredientId = null;
            Guid? batchId = null;

            if (input.Type == WasteType.InsumoVencido && input.ItemId.HasValue)
            {
                var ingredient = await ingredientRepository.GetByIdAsync(input.ItemId.Value, token)
                    ?? throw new NotFoundException("Insumo", input.ItemId.Value.ToString());

                var parsedUnit = UnitOfMeasureExtensions.Parse(unitCode);
                var deducted = Quantity.Of(input.Quantity, parsedUnit).ConvertToStrict(ingredient.PurchasePackageUnit);

                ingredient.DeductStock(deducted.Amount);
                await ingredientRepository.UpdateAsync(ingredient, token);

                itemName = ingredient.Name;
                unitCode = ingredient.PurchasePackageUnit.ToCode();
                directCostLost = Math.Round((deducted.Amount / ingredient.PurchasePackageQuantity) * ingredient.PurchaseCost, 2, MidpointRounding.AwayFromZero);
                ingredientId = ingredient.Id;
            }
            else if (input.Type == WasteType.ProductoDanado && input.ItemId.HasValue)
            {
                var batch = await batchRepository.GetByIdAsync(input.ItemId.Value, token)
                    ?? throw new NotFoundException("Lote", input.ItemId.Value.ToString());

                batch.ConsumeUnits(input.Quantity);
                await batchRepository.UpdateAsync(batch, token);

                itemName = batch.ProductName;
                unitCode = "pza";
                directCostLost = Math.Round(input.Quantity * batch.CostPerUnit, 2, MidpointRounding.AwayFromZero);
                batchId = batch.Id;
            }

            var waste = new WasteRecord(
                Guid.NewGuid(),
                businessId,
                wasteDate,
                input.Type,
                itemName,
                input.Quantity,
                unitCode,
                directCostLost,
                potentialRevenueLost,
                input.Reason,
                input.ItemId,
                input.Notes);

            await wasteRepository.AddAsync(waste, token);

            await ledger.AppendAsync(new InventoryMovement(
                Guid.NewGuid(),
                businessId,
                MovementType.ExitWaste,
                wasteDate,
                clock.UtcNow,
                input.Quantity,
                unitCode,
                ingredientId: ingredientId,
                batchId: batchId,
                wasteId: waste.Id,
                unitCost: directCostLost,
                notes: $"Merma ({input.Reason}): {itemName}"), token);

            await unitOfWork.SaveChangesAsync(token);
            return waste;
        }, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct = default)
    {
        var businessId = currentBusiness.BusinessId;

        await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var waste = await wasteRepository.GetByIdAsync(id, token)
                ?? throw new NotFoundException("Merma", id.ToString());

            Guid? ingredientId = null;
            Guid? batchId = null;

            if (waste.Type == WasteType.InsumoVencido && waste.ItemId.HasValue)
            {
                var ingredient = await ingredientRepository.GetByIdAsync(waste.ItemId.Value, token);
                if (ingredient is not null)
                {
                    var parsedUnit = UnitOfMeasureExtensions.Parse(waste.Unit);
                    var restored = Quantity.Of(waste.Quantity, parsedUnit).ConvertToStrict(ingredient.PurchasePackageUnit);
                    ingredient.AddStock(restored.Amount);
                    await ingredientRepository.UpdateAsync(ingredient, token);
                    ingredientId = ingredient.Id;
                }
            }
            else if (waste.Type == WasteType.ProductoDanado && waste.ItemId.HasValue)
            {
                var batch = await batchRepository.GetByIdAsync(waste.ItemId.Value, token);
                if (batch is not null)
                {
                    batch.RestoreUnits(waste.Quantity);
                    await batchRepository.UpdateAsync(batch, token);
                    batchId = batch.Id;
                }
            }

            await ledger.AppendAsync(new InventoryMovement(
                Guid.NewGuid(),
                businessId,
                MovementType.Reversal,
                clock.Today,
                clock.UtcNow,
                waste.Quantity,
                waste.Unit,
                ingredientId: ingredientId,
                batchId: batchId,
                wasteId: waste.Id,
                notes: $"Reversión merma: {waste.ItemName}"), token);

            await wasteRepository.DeleteAsync(waste, token);
            await unitOfWork.SaveChangesAsync(token);
        }, ct);
    }
}
