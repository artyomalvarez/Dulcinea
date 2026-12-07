using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/business")]
public sealed class BusinessController(IBusinessProfileUseCase businessUseCase) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<BusinessProfileResponse>> Get(CancellationToken ct)
    {
        var profile = await businessUseCase.GetAsync(ct);
        return profile is null ? NotFound() : Ok(profile.ToResponse());
    }

    [HttpPut]
    [HttpPatch]
    public async Task<ActionResult<BusinessProfileResponse>> Upsert(
        [FromBody] UpsertBusinessProfileRequest request,
        CancellationToken ct)
    {
        var updated = await businessUseCase.UpsertAsync(new UpsertBusinessProfileInput(
            request.BusinessName,
            request.Tagline,
            request.TaxId,
            request.OwnerName,
            request.Phone,
            request.Whatsapp,
            request.Email,
            request.Address,
            request.City,
            request.CurrencySymbol,
            request.CurrencyCode,
            request.DefaultTaxRate,
            request.TaxName,
            request.InvoicePrefix,
            request.InvoiceFooterMessage), ct);

        return Ok(updated.ToResponse());
    }
}
