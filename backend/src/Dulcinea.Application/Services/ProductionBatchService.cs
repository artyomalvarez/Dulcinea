using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.Services;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Application.Services;

public sealed class ProductionBatchService(
    ICurrentBusiness currentBusiness,
    IProductRepository productRepository,
    IIngredientRepository ingredientRepository,
    IProductionBatchRepository batchRepository,
    IInventoryLedger ledger,
    IIdempotencyStore idempotencyStore,
    IUnitOfWork unitOfWork,
    IClock clock) : IProductionBatchUseCase
{
    private const string RegisterOperation = "production-batch:register";

    public Task<IReadOnlyList<ProductionBatch>> GetAllAsync(CancellationToken ct = default) =>
        batchRepository.GetAllAsync(ct);

    public async Task<ProductionBatch> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await batchRepository.GetByIdAsync(id, ct) ?? throw new NotFoundException("Lote", id.ToString());

    public async Task<ProductionBatch> RegisterAsync(RegisterProductionBatchInput input, CancellationToken ct = default)
    {
        if (input.NumberOfBatches <= 0m)
            throw new InvalidInputException(nameof(input.NumberOfBatches), "La cantidad de tandas debe ser mayor a 0.");

        var replayed = await IdempotencyHelper.TryReplayAsync(
            idempotencyStore,
            RegisterOperation,
            input.IdempotencyKey,
            (existingId, token) => batchRepository.GetByIdAsync(existingId, token),
            ct);

        if (replayed is not null)
            return replayed;

        var businessId = currentBusiness.BusinessId;
        var batchDate = input.Date ?? clock.Today;

        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var innerReplay = await IdempotencyHelper.TryReplayAsync(
                idempotencyStore,
                RegisterOperation,
                input.IdempotencyKey,
                (existingId, t) => batchRepository.GetByIdAsync(existingId, t),
                token);
            if (innerReplay is not null)
                return innerReplay;

            var product = await productRepository.GetByIdAsync(input.ProductId, token)
                ?? throw new NotFoundException("Producto", input.ProductId.ToString());

            var ingredientIds = product.Ingredients.Select(i => i.IngredientId).Distinct().ToList();
            var ingredients = ingredientIds.Count == 0
                ? []
                : await ingredientRepository.GetByIdsAsync(ingredientIds, token);

            var totalUnits = Math.Round(product.BatchYieldUnits * input.NumberOfBatches, 4, MidpointRounding.AwayFromZero);
            var snapshots = StockService.DeductIngredientsForBatch(product, totalUnits, ingredients);

            foreach (var ingredient in ingredients)
            {
                await ingredientRepository.UpdateAsync(ingredient, token);
            }

            var metrics = CostCalculator.CalculateProductMetrics(product);
            var totalSuppliesCost = Math.Round(metrics.TotalBatchCost * input.NumberOfBatches, 2, MidpointRounding.AwayFromZero);
            var costPerUnit = CostCalculator.CalculateCostPerUnit(totalSuppliesCost, totalUnits);

            var batchId = Guid.NewGuid();
            var batchCode = $"L-{batchDate:yyyyMMdd}-{batchId.ToString("N")[..6].ToUpperInvariant()}";

            var batch = new ProductionBatch(
                batchId,
                businessId,
                batchCode,
                batchDate,
                product.Id,
                product.Name,
                input.NumberOfBatches,
                product.BatchYieldUnits,
                totalUnits,
                totalSuppliesCost,
                costPerUnit,
                unitsSold: 0m,
                notes: input.Notes,
                status: BatchStatus.Completado,
                recipeSnapshot: snapshots);

            await batchRepository.AddAsync(batch, token);

            foreach (var snap in snapshots.Where(s => s.DeductedInPurchaseUnit > 0m))
            {
                await ledger.AppendAsync(new InventoryMovement(
                    Guid.NewGuid(),
                    businessId,
                    MovementType.ExitBatch,
                    batchDate,
                    clock.UtcNow,
                    snap.DeductedInPurchaseUnit,
                    snap.PurchaseUnit.ToCode(),
                    ingredientId: snap.IngredientId,
                    batchId: batch.Id,
                    unitCost: snap.Cost,
                    notes: $"Producción {batch.BatchCode}: {product.Name}"), token);
            }

            await IdempotencyHelper.RecordAsync(idempotencyStore, RegisterOperation, input.IdempotencyKey, batch.Id, token);
            await unitOfWork.SaveChangesAsync(token);
            return batch;
        }, ct);
    }

    public async Task CancelAsync(Guid id, CancellationToken ct = default)
    {
        var businessId = currentBusiness.BusinessId;

        await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var batch = await batchRepository.GetByIdAsync(id, token)
                ?? throw new NotFoundException("Lote", id.ToString());

            if (batch.UnitsSold > 0m)
            {
                throw new BusinessRuleException(
                    "BATCH_HAS_SALES",
                    $"No se puede eliminar el lote {batch.BatchCode} porque ya tiene {batch.UnitsSold} unidades vendidas.");
            }

            var ingredientIds = batch.RecipeSnapshot.Select(s => s.IngredientId).Distinct().ToList();
            var ingredients = ingredientIds.Count == 0
                ? []
                : await ingredientRepository.GetByIdsAsync(ingredientIds, token);

            StockService.RestoreIngredientsFromSnapshot(batch, ingredients);

            foreach (var ingredient in ingredients)
            {
                await ingredientRepository.UpdateAsync(ingredient, token);
            }

            foreach (var snap in batch.RecipeSnapshot.Where(s => s.DeductedInPurchaseUnit > 0m))
            {
                await ledger.AppendAsync(new InventoryMovement(
                    Guid.NewGuid(),
                    businessId,
                    MovementType.Reversal,
                    clock.Today,
                    clock.UtcNow,
                    snap.DeductedInPurchaseUnit,
                    snap.PurchaseUnit.ToCode(),
                    ingredientId: snap.IngredientId,
                    batchId: batch.Id,
                    notes: $"Reversión lote {batch.BatchCode}"), token);
            }

            await batchRepository.DeleteAsync(batch, token);
            await unitOfWork.SaveChangesAsync(token);
        }, ct);
    }
}
