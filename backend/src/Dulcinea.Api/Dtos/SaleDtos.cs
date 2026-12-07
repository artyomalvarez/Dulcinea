using System.ComponentModel.DataAnnotations;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Api.Dtos;

public sealed record SaleLineRequest(
    Guid ProductId,
    decimal Quantity,
    decimal? OverrideUnitPrice = null);

public sealed record RegisterSaleRequest(
    [Required] string CustomerName,
    [Required] IReadOnlyList<SaleLineRequest> Items,
    PaymentMethod PaymentMethod = PaymentMethod.Efectivo,
    PaymentStatus PaymentStatus = PaymentStatus.Pagado,
    decimal? TaxRatePercent = null,
    DateOnly? Date = null,
    string? CustomerPhone = null,
    string? CustomerEmail = null,
    string? Notes = null,
    string? IdempotencyKey = null);

public sealed record SaleLineResponse(
    Guid ProductId,
    string ProductName,
    decimal Quantity,
    decimal UnitCost,
    decimal UnitPrice,
    decimal TotalPrice,
    decimal UnitProfit);

public sealed record SaleAllocationResponse(
    Guid BatchId,
    decimal Units,
    decimal UnitPrice);

public sealed record SaleResponse(
    Guid Id,
    string SaleNumber,
    DateOnly Date,
    string CustomerName,
    string? CustomerPhone,
    string? CustomerEmail,
    IReadOnlyList<SaleLineResponse> Items,
    decimal Subtotal,
    decimal TaxRatePercent,
    decimal TaxAmount,
    decimal TotalAmount,
    decimal TotalCost,
    decimal NetProfit,
    PaymentMethod PaymentMethod,
    PaymentStatus PaymentStatus,
    string? Notes,
    Guid? InvoiceId,
    IReadOnlyList<SaleAllocationResponse> Allocations);
