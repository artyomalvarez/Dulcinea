using System.ComponentModel.DataAnnotations;

namespace Dulcinea.Api.Dtos;

public sealed record UpsertBusinessProfileRequest(
    [Required] string BusinessName,
    string Tagline = "",
    string TaxId = "",
    string OwnerName = "",
    string Phone = "",
    string Whatsapp = "",
    string Email = "",
    string Address = "",
    string City = "",
    string CurrencySymbol = "$",
    string CurrencyCode = "COP",
    decimal DefaultTaxRate = 19m,
    string TaxName = "IVA",
    string InvoicePrefix = "FACT",
    string InvoiceFooterMessage = "Gracias por su compra.");

public sealed record BusinessProfileResponse(
    Guid Id,
    string BusinessName,
    string Tagline,
    string TaxId,
    string OwnerName,
    string Phone,
    string Whatsapp,
    string Email,
    string Address,
    string City,
    string CurrencySymbol,
    string CurrencyCode,
    decimal DefaultTaxRate,
    string TaxName,
    string InvoicePrefix,
    int NextInvoiceNumber,
    string InvoiceFooterMessage);
