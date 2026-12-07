namespace Dulcinea.Application.Ports.Out;

/// <summary>
/// Puerto de idempotencia (ADR-005) para evitar duplicados en reintentos de red.
/// La clave puede llegar en header HTTP ("Idempotency-Key") o en el cuerpo del POST.
/// </summary>
public interface IIdempotencyStore
{
    Task<string?> GetResponseJsonAsync(string operation, string key, CancellationToken ct = default);
    Task SaveResponseJsonAsync(string operation, string key, string responseJson, CancellationToken ct = default);
}
