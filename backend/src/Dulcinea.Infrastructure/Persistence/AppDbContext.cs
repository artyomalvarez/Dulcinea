using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Dulcinea.Infrastructure.Persistence;

public sealed class AppDbContext(
    DbContextOptions<AppDbContext> options,
    ICurrentBusiness currentBusiness)
    : IdentityDbContext<ApplicationUser, IdentityRole<Guid>, Guid>(options)
{
    // Evaluado por consulta en EF Core para mantener aislamiento estricto multi-tenant.
    internal Guid CurrentBusinessId => currentBusiness.BusinessId;

    public DbSet<BusinessProfile> BusinessProfiles => Set<BusinessProfile>();
    public DbSet<Ingredient> Ingredients => Set<Ingredient>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductionBatch> ProductionBatches => Set<ProductionBatch>();
    public DbSet<Sale> Sales => Set<Sale>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<WasteRecord> WasteRecords => Set<WasteRecord>();
    public DbSet<InventoryMovement> InventoryMovements => Set<InventoryMovement>();
    public DbSet<IdempotencyRecord> IdempotencyRecords => Set<IdempotencyRecord>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        modelBuilder.Entity<BusinessProfile>().HasQueryFilter(e => e.Id == CurrentBusinessId);
        modelBuilder.Entity<Ingredient>().HasQueryFilter(e => e.BusinessId == CurrentBusinessId);
        modelBuilder.Entity<Product>().HasQueryFilter(e => e.BusinessId == CurrentBusinessId);
        modelBuilder.Entity<ProductionBatch>().HasQueryFilter(e => e.BusinessId == CurrentBusinessId);
        modelBuilder.Entity<Sale>().HasQueryFilter(e => e.BusinessId == CurrentBusinessId);
        modelBuilder.Entity<Invoice>().HasQueryFilter(e => e.BusinessId == CurrentBusinessId);
        modelBuilder.Entity<WasteRecord>().HasQueryFilter(e => e.BusinessId == CurrentBusinessId);
        modelBuilder.Entity<InventoryMovement>().HasQueryFilter(e => e.BusinessId == CurrentBusinessId);
        modelBuilder.Entity<IdempotencyRecord>().HasQueryFilter(e => e.BusinessId == CurrentBusinessId);
    }
}
