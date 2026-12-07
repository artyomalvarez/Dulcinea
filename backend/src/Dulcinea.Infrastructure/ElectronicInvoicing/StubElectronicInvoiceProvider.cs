using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;

namespace Dulcinea.Infrastructure.ElectronicInvoicing;

/// <summary>
/// Adaptador stub de facturación electrónica DIAN (ADR-003) hasta conectar proveedor tecnológico habilitado.
/// </summary>
public sealed class StubElectronicInvoiceProvider : IElectronicInvoiceProvider
{
    public Task<ElectronicInvoiceResult> EmitAsync(Invoice invoice, CancellationToken ct = default)
    {
        var simulatedCufe = $"STUB-{invoice.InvoiceNumber}-{invoice.Id:N}"[..Math.Min(48, 22 + invoice.InvoiceNumber.Length)];
        return Task.FromResult(new ElectronicInvoiceResult(simulatedCufe, "PENDING_PROVIDER"));
    }
}
