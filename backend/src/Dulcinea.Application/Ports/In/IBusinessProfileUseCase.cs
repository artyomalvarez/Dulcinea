using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.In;

public sealed record UpsertBusinessProfileInput(
    string BusinessName,
    string Tagline,
    string TaxId,
    string OwnerName,
    string Phone,
    string Whatsapp,
    string Email,
    string Address,
    string City,
    string CurrencySymbol = "$",
    string CurrencyCode = "COP",
    decimal DefaultTaxRate = 19m,
    string TaxName = "IVA",
    string InvoicePrefix = "FACT",
    string InvoiceFooterMessage = "Gracias por su compra.");

public interface IBusinessProfileUseCase
{
    Task<BusinessProfile?> GetAsync(CancellationToken ct = default);
    Task<BusinessProfile> UpsertAsync(UpsertBusinessProfileInput input, CancellationToken ct = default);
}
