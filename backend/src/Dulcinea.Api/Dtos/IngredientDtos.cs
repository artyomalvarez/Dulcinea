using System.ComponentModel.DataAnnotations;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Api.Dtos;

public sealed record CreateIngredientRequest(
    [Required] string Name,
    string Category,
    decimal PurchasePackageQuantity,
    UnitOfMeasure PurchasePackageUnit,
    decimal PurchaseCost,
    decimal InitialStock = 0m,
    decimal MinStockAlert = 0m,
    string? Notes = null);

public sealed record UpdateIngredientRequest(
    [Required] string Name,
    string Category,
    decimal PurchasePackageQuantity,
    UnitOfMeasure PurchasePackageUnit,
    decimal PurchaseCost,
    decimal MinStockAlert = 0m,
    string? Notes = null);

public sealed record AdjustIngredientStockRequest(
    decimal DeltaQuantity,
    string? Notes = null);

public sealed record IngredientResponse(
    Guid Id,
    string Name,
    string Category,
    decimal PurchasePackageQuantity,
    string PurchasePackageUnit,
    decimal PurchaseCost,
    decimal CurrentStock,
    decimal MinStockAlert,
    string? Notes);

public sealed record InventoryMovementResponse(
    Guid Id,
    MovementType Type,
    DateOnly Date,
    DateTimeOffset CreatedAtUtc,
    Guid? IngredientId,
    Guid? BatchId,
    Guid? SaleId,
    Guid? WasteId,
    decimal Quantity,
    string Unit,
    decimal? UnitCost,
    Guid? ReferenceMovementId,
    string? Notes);
