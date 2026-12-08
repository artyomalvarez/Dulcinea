using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Dulcinea.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class HardenSupabaseRls : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                DECLARE
                    tbl text;
                    tables text[] := ARRAY[
                        'business_profiles',
                        'ingredients',
                        'inventory_movements',
                        'invoices',
                        'invoice_items',
                        'products',
                        'product_recipe_ingredients',
                        'production_batches',
                        'production_batch_recipe_snapshots',
                        'sales',
                        'sale_lines',
                        'sale_batch_allocations',
                        'waste_records',
                        'idempotency_records',
                        'AspNetUsers',
                        'AspNetRoles',
                        'AspNetRoleClaims',
                        'AspNetUserClaims',
                        'AspNetUserLogins',
                        'AspNetUserRoles',
                        'AspNetUserTokens',
                        '__EFMigrationsHistory'
                    ];
                BEGIN
                    -- Activa RLS por defecto (sin políticas públicas = deny-all para PostgREST/Data API).
                    -- El backend .NET conecta como propietario/pooler y conserva acceso completo.
                    FOREACH tbl IN ARRAY tables LOOP
                        IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
                            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
                        END IF;
                    END LOOP;

                    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
                        REVOKE USAGE ON SCHEMA public FROM anon;
                    END IF;

                    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
                        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
                        REVOKE USAGE ON SCHEMA public FROM authenticated;
                    END IF;
                END $$;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                DECLARE
                    tbl text;
                    tables text[] := ARRAY[
                        'business_profiles',
                        'ingredients',
                        'inventory_movements',
                        'invoices',
                        'invoice_items',
                        'products',
                        'product_recipe_ingredients',
                        'production_batches',
                        'production_batch_recipe_snapshots',
                        'sales',
                        'sale_lines',
                        'sale_batch_allocations',
                        'waste_records',
                        'idempotency_records',
                        'AspNetUsers',
                        'AspNetRoles',
                        'AspNetRoleClaims',
                        'AspNetUserClaims',
                        'AspNetUserLogins',
                        'AspNetUserRoles',
                        'AspNetUserTokens',
                        '__EFMigrationsHistory'
                    ];
                BEGIN
                    FOREACH tbl IN ARRAY tables LOOP
                        IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
                            EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', tbl);
                        END IF;
                    END LOOP;
                END $$;
                """);
        }
    }
}
