using Dulcinea.Application.Ports.Out;

namespace Dulcinea.Application.Services;

/// <summary>
/// Coordina la ejecución idempotente (ADR-005) guardando el Id del agregado creado.
/// </summary>
internal static class IdempotencyHelper
{
    public static async Task<T?> TryReplayAsync<T>(
        IIdempotencyStore store,
        string operation,
        string? idempotencyKey,
        Func<Guid, CancellationToken, Task<T?>> loadById,
        CancellationToken ct) where T : class
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey))
            return null;

        var stored = await store.GetResponseJsonAsync(operation, idempotencyKey.Trim(), ct);
        if (string.IsNullOrWhiteSpace(stored) || !Guid.TryParse(stored, out var existingId))
            return null;

        return await loadById(existingId, ct);
    }

    public static async Task RecordAsync(
        IIdempotencyStore store,
        string operation,
        string? idempotencyKey,
        Guid entityId,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey))
            return;

        await store.SaveResponseJsonAsync(operation, idempotencyKey.Trim(), entityId.ToString("D"), ct);
    }
}
