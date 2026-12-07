using Dulcinea.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Dulcinea.Infrastructure.Persistence.Configurations;

internal sealed class BusinessProfileConfiguration : IEntityTypeConfiguration<BusinessProfile>
{
    public void Configure(EntityTypeBuilder<BusinessProfile> builder)
    {
        builder.ToTable("business_profiles");
        builder.HasKey(x => x.Id);
        builder.Property(x => x.BusinessName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Tagline).HasMaxLength(240);
        builder.Property(x => x.TaxId).HasMaxLength(64);
        builder.Property(x => x.OwnerName).HasMaxLength(160);
        builder.Property(x => x.Phone).HasMaxLength(40);
        builder.Property(x => x.Whatsapp).HasMaxLength(40);
        builder.Property(x => x.Email).HasMaxLength(160);
        builder.Property(x => x.Address).HasMaxLength(240);
        builder.Property(x => x.City).HasMaxLength(100);
        builder.Property(x => x.CurrencySymbol).HasMaxLength(8).IsRequired();
        builder.Property(x => x.CurrencyCode).HasMaxLength(8).IsRequired();
        builder.Property(x => x.DefaultTaxRate).HasPrecision(6, 2);
        builder.Property(x => x.TaxName).HasMaxLength(32).IsRequired();
        builder.Property(x => x.InvoicePrefix).HasMaxLength(16).IsRequired();
        builder.Property(x => x.InvoiceFooterMessage).HasMaxLength(400);
        builder.Property<uint>("xmin").IsRowVersion();
    }
}

internal sealed class IngredientConfiguration : IEntityTypeConfiguration<Ingredient>
{
    public void Configure(EntityTypeBuilder<Ingredient> builder)
    {
        builder.ToTable("ingredients");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.BusinessId, x.Name });
        builder.Property(x => x.Name).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Category).HasMaxLength(80).IsRequired();
        builder.Property(x => x.PurchasePackageQuantity).HasPrecision(18, 4);
        builder.Property(x => x.PurchasePackageUnit).HasConversion<string>().HasMaxLength(16).IsRequired();
        builder.Property(x => x.PurchaseCost).HasPrecision(18, 2);
        builder.Property(x => x.CurrentStock).HasPrecision(18, 4);
        builder.Property(x => x.MinStockAlert).HasPrecision(18, 4);
        builder.Property(x => x.Notes).HasMaxLength(1000);
        builder.Property<uint>("xmin").IsRowVersion();
    }
}

internal sealed class ProductConfiguration : IEntityTypeConfiguration<Product>
{
    public void Configure(EntityTypeBuilder<Product> builder)
    {
        builder.ToTable("products");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.BusinessId, x.Name });
        builder.Property(x => x.Name).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Category).HasMaxLength(80).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(1000);
        builder.Property(x => x.OtherDirectCosts).HasPrecision(18, 2);
        builder.Property(x => x.BatchYieldUnits).HasPrecision(18, 4);
        builder.Property(x => x.YieldUnitName).HasMaxLength(40).IsRequired();
        builder.Property(x => x.SuggestedMarginPercent).HasPrecision(6, 2);
        builder.Property(x => x.SellingPrice).HasPrecision(18, 2);
        builder.Property(x => x.Notes).HasMaxLength(1000);
        builder.Property(x => x.ImageUrl).HasMaxLength(500);

        builder.Navigation(x => x.Ingredients).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.OwnsMany(x => x.Ingredients, nav =>
        {
            nav.ToTable("product_recipe_ingredients");
            nav.WithOwner().HasForeignKey("ProductId");
            nav.Property<int>("Id").ValueGeneratedOnAdd();
            nav.HasKey("Id");
            nav.Property(i => i.Name).HasMaxLength(160).IsRequired();
            nav.Property(i => i.Quantity).HasPrecision(18, 4);
            nav.Property(i => i.RecipeUnit).HasConversion<string>().HasMaxLength(16).IsRequired();
            nav.Property(i => i.CalculatedCost).HasPrecision(18, 2);
        });

        builder.Property<uint>("xmin").IsRowVersion();
    }
}

internal sealed class ProductionBatchConfiguration : IEntityTypeConfiguration<ProductionBatch>
{
    public void Configure(EntityTypeBuilder<ProductionBatch> builder)
    {
        builder.ToTable("production_batches");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.BusinessId, x.BatchCode }).IsUnique();
        builder.HasIndex(x => new { x.BusinessId, x.ProductId, x.Date });
        builder.Property(x => x.BatchCode).HasMaxLength(64).IsRequired();
        builder.Property(x => x.ProductName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.NumberOfBatches).HasPrecision(18, 4);
        builder.Property(x => x.UnitsPerBatch).HasPrecision(18, 4);
        builder.Property(x => x.TotalUnitsProduced).HasPrecision(18, 4);
        builder.Property(x => x.TotalSuppliesCost).HasPrecision(18, 2);
        builder.Property(x => x.CostPerUnit).HasPrecision(18, 2);
        builder.Property(x => x.UnitsSold).HasPrecision(18, 4);
        builder.Property(x => x.Notes).HasMaxLength(1000);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Ignore(x => x.AvailableUnits);

        builder.Navigation(x => x.RecipeSnapshot).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.OwnsMany(x => x.RecipeSnapshot, nav =>
        {
            nav.ToTable("production_batch_recipe_snapshots");
            nav.WithOwner().HasForeignKey("BatchId");
            nav.Property<int>("Id").ValueGeneratedOnAdd();
            nav.HasKey("Id");
            nav.Property(s => s.Name).HasMaxLength(160).IsRequired();
            nav.Property(s => s.Quantity).HasPrecision(18, 4);
            nav.Property(s => s.RecipeUnit).HasConversion<string>().HasMaxLength(16).IsRequired();
            nav.Property(s => s.DeductedInPurchaseUnit).HasPrecision(18, 4);
            nav.Property(s => s.PurchaseUnit).HasConversion<string>().HasMaxLength(16).IsRequired();
            nav.Property(s => s.Cost).HasPrecision(18, 2);
        });

        builder.Property<uint>("xmin").IsRowVersion();
    }
}

internal sealed class SaleConfiguration : IEntityTypeConfiguration<Sale>
{
    public void Configure(EntityTypeBuilder<Sale> builder)
    {
        builder.ToTable("sales");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.BusinessId, x.SaleNumber }).IsUnique();
        builder.HasIndex(x => new { x.BusinessId, x.Date });
        builder.Property(x => x.SaleNumber).HasMaxLength(64).IsRequired();
        builder.Property(x => x.CustomerName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.CustomerPhone).HasMaxLength(40);
        builder.Property(x => x.CustomerEmail).HasMaxLength(160);
        builder.Property(x => x.Subtotal).HasPrecision(18, 2);
        builder.Property(x => x.TaxRatePercent).HasPrecision(6, 2);
        builder.Property(x => x.TaxAmount).HasPrecision(18, 2);
        builder.Property(x => x.TotalAmount).HasPrecision(18, 2);
        builder.Property(x => x.TotalCost).HasPrecision(18, 2);
        builder.Property(x => x.NetProfit).HasPrecision(18, 2);
        builder.Property(x => x.PaymentMethod).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Property(x => x.PaymentStatus).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Property(x => x.Notes).HasMaxLength(1000);

        builder.Navigation(x => x.Items).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.OwnsMany(x => x.Items, nav =>
        {
            nav.ToTable("sale_lines");
            nav.WithOwner().HasForeignKey("SaleId");
            nav.Property<int>("Id").ValueGeneratedOnAdd();
            nav.HasKey("Id");
            nav.Property(l => l.ProductName).HasMaxLength(160).IsRequired();
            nav.Property(l => l.Quantity).HasPrecision(18, 4);
            nav.Property(l => l.UnitCost).HasPrecision(18, 2);
            nav.Property(l => l.UnitPrice).HasPrecision(18, 2);
            nav.Property(l => l.TotalPrice).HasPrecision(18, 2);
            nav.Property(l => l.UnitProfit).HasPrecision(18, 2);
        });

        builder.Navigation(x => x.Allocations).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.OwnsMany(x => x.Allocations, nav =>
        {
            nav.ToTable("sale_batch_allocations");
            nav.WithOwner().HasForeignKey("SaleId");
            nav.Property<int>("Id").ValueGeneratedOnAdd();
            nav.HasKey("Id");
            nav.Property(a => a.Units).HasPrecision(18, 4);
            nav.Property(a => a.UnitPrice).HasPrecision(18, 2);
        });

        builder.Property<uint>("xmin").IsRowVersion();
    }
}

internal sealed class InvoiceConfiguration : IEntityTypeConfiguration<Invoice>
{
    public void Configure(EntityTypeBuilder<Invoice> builder)
    {
        builder.ToTable("invoices");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.BusinessId, x.InvoiceNumber }).IsUnique();
        builder.Property(x => x.InvoiceNumber).HasMaxLength(64).IsRequired();
        builder.Property(x => x.BusinessName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.BusinessTaxId).HasMaxLength(64);
        builder.Property(x => x.BusinessAddress).HasMaxLength(240);
        builder.Property(x => x.BusinessPhone).HasMaxLength(40);
        builder.Property(x => x.BusinessEmail).HasMaxLength(160);
        builder.Property(x => x.CustomerName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.CustomerTaxId).HasMaxLength(64);
        builder.Property(x => x.CustomerAddress).HasMaxLength(240);
        builder.Property(x => x.CustomerPhone).HasMaxLength(40);
        builder.Property(x => x.CustomerEmail).HasMaxLength(160);
        builder.Property(x => x.Subtotal).HasPrecision(18, 2);
        builder.Property(x => x.TaxRatePercent).HasPrecision(6, 2);
        builder.Property(x => x.TaxAmount).HasPrecision(18, 2);
        builder.Property(x => x.Total).HasPrecision(18, 2);
        builder.Property(x => x.PaymentMethod).HasMaxLength(40).IsRequired();
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Property(x => x.Notes).HasMaxLength(1000);
        builder.Property(x => x.ElectronicCufe).HasMaxLength(128);
        builder.Property(x => x.ElectronicStatus).HasMaxLength(64);

        builder.Navigation(x => x.Items).UsePropertyAccessMode(PropertyAccessMode.Field);
        builder.OwnsMany(x => x.Items, nav =>
        {
            nav.ToTable("invoice_items");
            nav.WithOwner().HasForeignKey("InvoiceId");
            nav.Property(i => i.Id).ValueGeneratedNever();
            nav.HasKey(i => i.Id);
            nav.Property(i => i.Description).HasMaxLength(240).IsRequired();
            nav.Property(i => i.Quantity).HasPrecision(18, 4);
            nav.Property(i => i.UnitPrice).HasPrecision(18, 2);
            nav.Property(i => i.Amount).HasPrecision(18, 2);
        });

        builder.Property<uint>("xmin").IsRowVersion();
    }
}

internal sealed class WasteRecordConfiguration : IEntityTypeConfiguration<WasteRecord>
{
    public void Configure(EntityTypeBuilder<WasteRecord> builder)
    {
        builder.ToTable("waste_records");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.BusinessId, x.Date });
        builder.Property(x => x.Type).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.ItemName).HasMaxLength(160).IsRequired();
        builder.Property(x => x.Quantity).HasPrecision(18, 4);
        builder.Property(x => x.Unit).HasMaxLength(16).IsRequired();
        builder.Property(x => x.DirectCostLost).HasPrecision(18, 2);
        builder.Property(x => x.PotentialRevenueLost).HasPrecision(18, 2);
        builder.Property(x => x.Reason).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.Notes).HasMaxLength(1000);
    }
}

internal sealed class InventoryMovementConfiguration : IEntityTypeConfiguration<InventoryMovement>
{
    public void Configure(EntityTypeBuilder<InventoryMovement> builder)
    {
        builder.ToTable("inventory_movements");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.BusinessId, x.CreatedAtUtc });
        builder.HasIndex(x => new { x.BusinessId, x.IngredientId });
        builder.Property(x => x.Type).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Property(x => x.Quantity).HasPrecision(18, 4);
        builder.Property(x => x.Unit).HasMaxLength(16).IsRequired();
        builder.Property(x => x.UnitCost).HasPrecision(18, 2);
        builder.Property(x => x.Notes).HasMaxLength(500);
    }
}

internal sealed class IdempotencyRecordConfiguration : IEntityTypeConfiguration<IdempotencyRecord>
{
    public void Configure(EntityTypeBuilder<IdempotencyRecord> builder)
    {
        builder.ToTable("idempotency_records");
        builder.HasKey(x => x.Id);
        builder.HasIndex(x => new { x.BusinessId, x.Operation, x.Key }).IsUnique();
        builder.Property(x => x.Operation).HasMaxLength(64).IsRequired();
        builder.Property(x => x.Key).HasMaxLength(128).IsRequired();
        builder.Property(x => x.ResponseJson).IsRequired();
    }
}
