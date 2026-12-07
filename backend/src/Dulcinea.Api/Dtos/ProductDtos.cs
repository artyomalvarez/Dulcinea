using System.ComponentModel.DataAnnotations;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Api.Dtos;

public sealed record RecipeIngredientRequest(
    Guid IngredientId,
    decimal Quantity,
    UnitOfMeasure RecipeUnit);

public sealed record UpsertProductRequest(
    [Required] string Name,
    string Category,
    IReadOnlyList<RecipeIngredientRequest> Ingredients,
    decimal OtherDirectCosts,
    decimal BatchYieldUnits,
    string YieldUnitName,
    decimal SuggestedMarginPercent,
    decimal SellingPrice,
    string? Description = null,
    string? Notes = null,
    string? ImageUrl = null);

public sealed record RecipeIngredientResponse(
    Guid IngredientId,
    string Name,
    decimal Quantity,
    string RecipeUnit,
    decimal CalculatedCost);

public sealed record ProductResponse(
    Guid Id,
    string Name,
    string Category,
    string? Description,
    IReadOnlyList<RecipeIngredientResponse> Ingredients,
    decimal OtherDirectCosts,
    decimal BatchYieldUnits,
    string YieldUnitName,
    decimal SuggestedMarginPercent,
    decimal SellingPrice,
    string? Notes,
    string? ImageUrl);
