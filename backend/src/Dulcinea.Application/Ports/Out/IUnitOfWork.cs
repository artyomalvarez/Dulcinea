namespace Dulcinea.Application.Ports.Out;

/// <summary>
/// Coordina transacciones atómicas y persistencia de cambios sin exponer EF Core a Application.
/// </summary>
public interface IUnitOfWork
{
    Task<T> ExecuteInTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken ct = default);
    Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken ct = default);
    Task SaveChangesAsync(CancellationToken ct = default);
}
