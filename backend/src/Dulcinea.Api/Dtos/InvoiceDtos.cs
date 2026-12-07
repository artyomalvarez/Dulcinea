using System.ComponentModel.DataAnnotations;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Api.Dtos;

public sealed record InvoiceItemRequest(
    [Required] string Description,
    decimal Quantity,
    decimal UnitPrice);

public sealed record IssueInvoiceRequest(
    [Required] string CustomerName,
    [Required] IReadOnlyList<InvoiceItemRequest> Items,
    string PaymentMethod = "Efectivo",
    DateOnly? IssueDate = null,
    DateOnly? DueDate = null,
    decimal? TaxRatePercent = null,
    string? CustomerTaxId = null,
    string? CustomerAddress = null,
    string? CustomerPhone = null,
    string? CustomerEmail = null,
    string? Notes = null,
    Guid? SaleId = null,
    bool EmitElectronic = false,
    string? IdempotencyKey = null);

public sealed record InvoiceItemResponse(
    Guid Id,
    string Description,
    decimal Quantity,
    decimal UnitPrice,
    decimal Amount);

public sealed record InvoiceResponse(
    Guid Id,
    string InvoiceNumber,
    DateOnly IssueDate,
    DateOnly DueDate,
    string BusinessName,
    string BusinessTaxId,
    string BusinessAddress,
    string BusinessPhone,
    string BusinessEmail,
    string CustomerName,
    string? CustomerTaxId,
    string? CustomerAddress,
    string? CustomerPhone,
    string? CustomerEmail,
    IReadOnlyList<InvoiceItemResponse> Items,
    decimal Subtotal,
    decimal TaxRatePercent,
    decimal TaxAmount,
    decimal Total,
    string PaymentMethod,
    InvoiceStatus Status,
    string? Notes,
    Guid? SaleId,
    string? ElectronicCufe,
    string? ElectronicStatus);
