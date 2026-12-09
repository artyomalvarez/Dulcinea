using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Dulcinea.Infrastructure.Persistence;

internal static class EfRepositoryExtensions
{
    public static Task MarkModifiedIfDetached<T>(this AppDbContext db, T entity) where T : class
    {
        if (db.Entry(entity).State == EntityState.Detached)
            db.Set<T>().Update(entity);
        return Task.CompletedTask;
    }
}

public sealed class EfBusinessRepository(AppDbContext db) : IBusinessRepository
{
    public Task<BusinessProfile?> GetAsync(Guid businessId, CancellationToken ct = default) =>
        db.BusinessProfiles.FirstOrDefaultAsync(b => b.Id == businessId, ct);

    public Task AddAsync(BusinessProfile profile, CancellationToken ct = default) =>
        db.BusinessProfiles.AddAsync(profile, ct).AsTask();

    public Task UpdateAsync(BusinessProfile profile, CancellationToken ct = default) =>
        db.MarkModifiedIfDetached(profile);
}

public sealed class EfIngredientRepository(AppDbContext db) : IIngredientRepository
{
    public async Task<IReadOnlyList<Ingredient>> GetAllAsync(CancellationToken ct = default) =>
        await db.Ingredients.OrderBy(i => i.Name).ToListAsync(ct);

    public Task<Ingredient?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        db.Ingredients.FirstOrDefaultAsync(i => i.Id == id, ct);

    public async Task<IReadOnlyList<Ingredient>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default)
    {
        var idSet = ids.Distinct().ToList();
        return await db.Ingredients.Where(i => idSet.Contains(i.Id)).ToListAsync(ct);
    }

    public Task AddAsync(Ingredient ingredient, CancellationToken ct = default) =>
        db.Ingredients.AddAsync(ingredient, ct).AsTask();

    public Task UpdateAsync(Ingredient ingredient, CancellationToken ct = default) =>
        db.MarkModifiedIfDetached(ingredient);

    public Task DeleteAsync(Ingredient ingredient, CancellationToken ct = default)
    {
        db.Ingredients.Remove(ingredient);
        return Task.CompletedTask;
    }
}

public sealed class EfProductRepository(AppDbContext db) : IProductRepository
{
    public async Task<IReadOnlyList<Product>> GetAllAsync(CancellationToken ct = default) =>
        await db.Products.OrderBy(p => p.Name).ToListAsync(ct);

    public Task<Product?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        db.Products.FirstOrDefaultAsync(p => p.Id == id, ct);

    public async Task<IReadOnlyList<Product>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default)
    {
        var idSet = ids.Distinct().ToList();
        return await db.Products.Where(p => idSet.Contains(p.Id)).ToListAsync(ct);
    }

    public Task AddAsync(Product product, CancellationToken ct = default) =>
        db.Products.AddAsync(product, ct).AsTask();

    public Task UpdateAsync(Product product, CancellationToken ct = default) =>
        db.MarkModifiedIfDetached(product);

    public Task DeleteAsync(Product product, CancellationToken ct = default)
    {
        db.Products.Remove(product);
        return Task.CompletedTask;
    }
}

public sealed class EfProductionBatchRepository(AppDbContext db) : IProductionBatchRepository
{
    public async Task<IReadOnlyList<ProductionBatch>> GetAllAsync(CancellationToken ct = default) =>
        await db.ProductionBatches.OrderByDescending(b => b.Date).ThenByDescending(b => b.BatchCode).ToListAsync(ct);

    public Task<ProductionBatch?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        db.ProductionBatches.FirstOrDefaultAsync(b => b.Id == id, ct);

    public async Task<IReadOnlyList<ProductionBatch>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default)
    {
        var idSet = ids.Distinct().ToList();
        return await db.ProductionBatches.Where(b => idSet.Contains(b.Id)).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<ProductionBatch>> GetAvailableByProductIdsAsync(IEnumerable<Guid> productIds, CancellationToken ct = default)
    {
        var idSet = productIds.Distinct().ToList();
        return await db.ProductionBatches
            .Where(b => idSet.Contains(b.ProductId) && b.UnitsSold < b.TotalUnitsProduced)
            .OrderBy(b => b.Date)
            .ThenBy(b => b.BatchCode)
            .ToListAsync(ct);
    }

    public Task AddAsync(ProductionBatch batch, CancellationToken ct = default) =>
        db.ProductionBatches.AddAsync(batch, ct).AsTask();

    public Task UpdateAsync(ProductionBatch batch, CancellationToken ct = default) =>
        db.MarkModifiedIfDetached(batch);

    public Task DeleteAsync(ProductionBatch batch, CancellationToken ct = default)
    {
        db.ProductionBatches.Remove(batch);
        return Task.CompletedTask;
    }
}

public sealed class EfSaleRepository(AppDbContext db) : ISaleRepository
{
    public async Task<IReadOnlyList<Sale>> GetAllAsync(CancellationToken ct = default) =>
        await db.Sales.OrderByDescending(s => s.Date).ThenByDescending(s => s.SaleNumber).ToListAsync(ct);

    public Task<Sale?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        db.Sales.FirstOrDefaultAsync(s => s.Id == id, ct);

    public Task AddAsync(Sale sale, CancellationToken ct = default) =>
        db.Sales.AddAsync(sale, ct).AsTask();

    public Task UpdateAsync(Sale sale, CancellationToken ct = default) =>
        db.MarkModifiedIfDetached(sale);

    public Task DeleteAsync(Sale sale, CancellationToken ct = default)
    {
        db.Sales.Remove(sale);
        return Task.CompletedTask;
    }
}

public sealed class EfInvoiceRepository(AppDbContext db) : IInvoiceRepository
{
    public async Task<IReadOnlyList<Invoice>> GetAllAsync(CancellationToken ct = default) =>
        await db.Invoices.OrderByDescending(i => i.IssueDate).ThenByDescending(i => i.InvoiceNumber).ToListAsync(ct);

    public Task<Invoice?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        db.Invoices.FirstOrDefaultAsync(i => i.Id == id, ct);

    public Task AddAsync(Invoice invoice, CancellationToken ct = default) =>
        db.Invoices.AddAsync(invoice, ct).AsTask();

    public Task UpdateAsync(Invoice invoice, CancellationToken ct = default) =>
        db.MarkModifiedIfDetached(invoice);
}

public sealed class EfWasteRepository(AppDbContext db) : IWasteRepository
{
    public async Task<IReadOnlyList<WasteRecord>> GetAllAsync(CancellationToken ct = default) =>
        await db.WasteRecords.OrderByDescending(w => w.Date).ToListAsync(ct);

    public Task<WasteRecord?> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        db.WasteRecords.FirstOrDefaultAsync(w => w.Id == id, ct);

    public Task AddAsync(WasteRecord waste, CancellationToken ct = default) =>
        db.WasteRecords.AddAsync(waste, ct).AsTask();

    public Task DeleteAsync(WasteRecord waste, CancellationToken ct = default)
    {
        db.WasteRecords.Remove(waste);
        return Task.CompletedTask;
    }
}

public sealed class EfInventoryLedger(AppDbContext db) : IInventoryLedger
{
    public Task AppendAsync(InventoryMovement movement, CancellationToken ct = default) =>
        db.InventoryMovements.AddAsync(movement, ct).AsTask();

    public async Task<IReadOnlyList<InventoryMovement>> GetMovementsAsync(Guid? ingredientId = null, CancellationToken ct = default)
    {
        var query = db.InventoryMovements.AsQueryable();
        if (ingredientId.HasValue)
            query = query.Where(m => m.IngredientId == ingredientId.Value);

        return await query.OrderByDescending(m => m.CreatedAtUtc).ToListAsync(ct);
    }
}

public sealed class EfIdempotencyStore(
    AppDbContext db,
    ICurrentBusiness currentBusiness,
    IClock clock) : IIdempotencyStore
{
    public async Task<string?> GetResponseJsonAsync(string operation, string key, CancellationToken ct = default)
    {
        var record = await db.IdempotencyRecords
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Operation == operation && r.Key == key, ct);
        return record?.ResponseJson;
    }

    public Task SaveResponseJsonAsync(string operation, string key, string responseJson, CancellationToken ct = default)
    {
        var entry = new IdempotencyRecord
        {
            Id = Guid.NewGuid(),
            BusinessId = currentBusiness.BusinessId,
            Operation = operation,
            Key = key,
            ResponseJson = responseJson,
            CreatedAtUtc = clock.UtcNow
        };
        return db.IdempotencyRecords.AddAsync(entry, ct).AsTask();
    }
}
