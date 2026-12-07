using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Services;

public sealed class BusinessProfileService(
    ICurrentBusiness currentBusiness,
    IBusinessRepository repository,
    IUnitOfWork unitOfWork) : IBusinessProfileUseCase
{
    public Task<BusinessProfile?> GetAsync(CancellationToken ct = default) =>
        repository.GetAsync(currentBusiness.BusinessId, ct);

    public async Task<BusinessProfile> UpsertAsync(UpsertBusinessProfileInput input, CancellationToken ct = default)
    {
        var businessId = currentBusiness.BusinessId;
        var existing = await repository.GetAsync(businessId, ct);

        if (existing is null)
        {
            var created = new BusinessProfile(
                businessId,
                input.BusinessName,
                input.Tagline,
                input.TaxId,
                input.OwnerName,
                input.Phone,
                input.Whatsapp,
                input.Email,
                input.Address,
                input.City,
                input.CurrencySymbol,
                input.CurrencyCode,
                input.DefaultTaxRate,
                input.TaxName,
                input.InvoicePrefix,
                nextInvoiceNumber: 1,
                input.InvoiceFooterMessage);

            await repository.AddAsync(created, ct);
            await unitOfWork.SaveChangesAsync(ct);
            return created;
        }

        existing.UpdateProfile(
            input.BusinessName,
            input.Tagline,
            input.TaxId,
            input.OwnerName,
            input.Phone,
            input.Whatsapp,
            input.Email,
            input.Address,
            input.City,
            input.CurrencySymbol,
            input.CurrencyCode,
            input.DefaultTaxRate,
            input.TaxName,
            input.InvoicePrefix,
            input.InvoiceFooterMessage);

        await repository.UpdateAsync(existing, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return existing;
    }
}
