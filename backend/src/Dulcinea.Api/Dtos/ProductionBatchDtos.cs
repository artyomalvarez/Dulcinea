using Dulcinea.Domain.Enums;

namespace Dulcinea.Api.Dtos;

public sealed record RegisterProductionBatchRequest(
    Guid ProductId,
    decimal NumberOfBatches,
    DateOnly? Date = null,
    string? Notes = null,
    string? IdempotencyKey = null);

public sealed record RecipeSnapshotResponse(
    Guid IngredientId,
    string Name,
    decimal Quantity,
    string RecipeUnit,
    decimal DeductedInPurchaseUnit,
    string PurchaseUnit,
    decimal Cost);

public sealed record ProductionBatchResponse(
    Guid Id,
    string BatchCode,
    DateOnly Date,
    Guid ProductId,
    string ProductName,
    decimal NumberOfBatches,
    decimal UnitsPerBatch,
    decimal TotalUnitsProduced,
    decimal TotalSuppliesCost,
    decimal CostPerUnit,
    decimal UnitsSold,
    decimal AvailableUnits,
    string? Notes,
    BatchStatus Status,
    IReadOnlyList<RecipeSnapshotResponse> RecipeSnapshot);
