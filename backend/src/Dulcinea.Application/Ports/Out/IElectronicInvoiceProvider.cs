using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.Out;

public sealed record ElectronicInvoiceResult(string? Cufe, string Status);

/// <summary>
/// Puerto secundario (ADR-003) para emisión electrónica ante proveedor autorizado / DIAN.
/// </summary>
public interface IElectronicInvoiceProvider
{
    Task<ElectronicInvoiceResult> EmitAsync(Invoice invoice, CancellationToken ct = default);
}
