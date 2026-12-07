using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Exceptions;
using Microsoft.AspNetCore.Http;

namespace Dulcinea.Infrastructure.Identity;

/// <summary>
/// Resuelve el BusinessId autorizado únicamente desde los claims autenticados en HttpContext.
/// Nunca acepta un BusinessId enviado por el cliente.
/// </summary>
public sealed class HttpCurrentBusiness(IHttpContextAccessor httpContextAccessor) : ICurrentBusiness
{
    public const string BusinessIdClaimType = "business_id";

    public Guid BusinessId
    {
        get
        {
            var raw = httpContextAccessor.HttpContext?.User?.FindFirst(BusinessIdClaimType)?.Value;
            if (Guid.TryParse(raw, out var businessId) && businessId != Guid.Empty)
                return businessId;

            throw new BusinessRuleException("UNAUTHENTICATED", "Sesión no autenticada o sin negocio asignado.");
        }
    }
}
