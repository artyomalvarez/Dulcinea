using Dulcinea.Domain.Enums;

namespace Dulcinea.Api.Dtos;

public sealed record RegisterWasteRequest(
    WasteType Type,
    Guid? ItemId,
    string? ItemName,
    decimal Quantity,
    string Unit,
    WasteReason Reason,
    DateOnly? Date = null,
    string? Notes = null);

public sealed record WasteResponse(
    Guid Id,
    DateOnly Date,
    WasteType Type,
    Guid? ItemId,
    string ItemName,
    decimal Quantity,
    string Unit,
    decimal DirectCostLost,
    decimal PotentialRevenueLost,
    WasteReason Reason,
    string? Notes);
