using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Exceptions;
using Microsoft.EntityFrameworkCore;

namespace Dulcinea.Infrastructure.Persistence;

public sealed class EfUnitOfWork(AppDbContext dbContext) : IUnitOfWork
{
    public async Task<T> ExecuteInTransactionAsync<T>(Func<CancellationToken, Task<T>> action, CancellationToken ct = default)
    {
        if (dbContext.Database.CurrentTransaction is not null)
            return await action(ct);

        await using var tx = await dbContext.Database.BeginTransactionAsync(ct);
        try
        {
            var result = await action(ct);
            await tx.CommitAsync(ct);
            return result;
        }
        catch
        {
            await tx.RollbackAsync(ct);
            throw;
        }
    }

    public Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken ct = default) =>
        ExecuteInTransactionAsync(async token =>
        {
            await action(token);
            return true;
        }, ct);

    public async Task SaveChangesAsync(CancellationToken ct = default)
    {
        try
        {
            await dbContext.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            var entryName = ex.Entries.FirstOrDefault()?.Metadata.ClrType.Name ?? "Entidad";
            throw new ConcurrencyException(entryName, "conflict");
        }
    }
}
