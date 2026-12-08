using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Application.Services;
using Dulcinea.Infrastructure.ElectronicInvoicing;
using Dulcinea.Infrastructure.Identity;
using Dulcinea.Infrastructure.Persistence;
using Dulcinea.Infrastructure.System;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Dulcinea.Infrastructure;

/// <summary>
/// Composition Root de los adaptadores secundarios (PostgreSQL, Identity, DIAN, reloj)
/// y servicios de aplicación (Ports/In -> Services).
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration,
        bool isDevelopment = true)
    {
        var configuredConnectionString = configuration.GetConnectionString("DefaultConnection");
        if (!isDevelopment &&
            (string.IsNullOrWhiteSpace(configuredConnectionString) ||
             configuredConnectionString.Contains("dulcinea_dev", StringComparison.OrdinalIgnoreCase)))
        {
            throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection no está configurada para este entorno. " +
                "Define el secreto ConnectionStrings__DefaultConnection (en Render + Supabase usa el Session Pooler puerto 5432, IPv4) antes de iniciar.");
        }

        var connectionString = string.IsNullOrWhiteSpace(configuredConnectionString)
            ? "Host=localhost;Port=5432;Database=dulcinea;Username=dulcinea;Password=dulcinea_dev"
            : configuredConnectionString;

        services.AddDbContext<AppDbContext>(options => options.UseNpgsql(connectionString));
        services.AddHttpContextAccessor();

        var allowOpenRegistration = configuration.GetValue<bool?>("Auth:AllowOpenRegistration") ?? isDevelopment;
        services.AddSingleton(new RegistrationPolicy(allowOpenRegistration));

        services.AddIdentity<ApplicationUser, IdentityRole<Guid>>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
                options.Password.RequireDigit = true;
                options.Password.RequireLowercase = true;
                options.Password.RequireUppercase = false;
                options.Password.RequireNonAlphanumeric = false;
                options.Lockout.MaxFailedAccessAttempts = 5;
                options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(10);
            })
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();

        var crossSiteCookie = configuration.GetValue<bool>("Auth:CrossSiteCookie");

        services.ConfigureApplicationCookie(options =>
        {
            options.Cookie.Name = "dulcinea.auth";
            options.Cookie.HttpOnly = true;
            options.Cookie.SameSite = crossSiteCookie ? SameSiteMode.None : SameSiteMode.Lax;
            options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
            options.ExpireTimeSpan = TimeSpan.FromDays(7);
            options.SlidingExpiration = true;
            options.Events.OnRedirectToLogin = ctx =>
            {
                ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
                return Task.CompletedTask;
            };
            options.Events.OnRedirectToAccessDenied = ctx =>
            {
                ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                return Task.CompletedTask;
            };
        });

        // Adaptadores transversales
        services.AddSingleton<IClock, SystemClock>();
        services.AddScoped<ICurrentBusiness, HttpCurrentBusiness>();
        services.AddScoped<IElectronicInvoiceProvider, StubElectronicInvoiceProvider>();

        // Puertos de salida (Persistencia)
        services.AddScoped<IUnitOfWork, EfUnitOfWork>();
        services.AddScoped<IBusinessRepository, EfBusinessRepository>();
        services.AddScoped<IIngredientRepository, EfIngredientRepository>();
        services.AddScoped<IProductRepository, EfProductRepository>();
        services.AddScoped<IProductionBatchRepository, EfProductionBatchRepository>();
        services.AddScoped<ISaleRepository, EfSaleRepository>();
        services.AddScoped<IInvoiceRepository, EfInvoiceRepository>();
        services.AddScoped<IWasteRepository, EfWasteRepository>();
        services.AddScoped<IInventoryLedger, EfInventoryLedger>();
        services.AddScoped<IIdempotencyStore, EfIdempotencyStore>();

        // Puertos de entrada -> Servicios de aplicación / identidad
        services.AddScoped<IAuthUseCase, IdentityAuthService>();
        services.AddScoped<IBusinessProfileUseCase, BusinessProfileService>();
        services.AddScoped<IIngredientUseCase, IngredientService>();
        services.AddScoped<IProductUseCase, ProductService>();
        services.AddScoped<IProductionBatchUseCase, ProductionBatchService>();
        services.AddScoped<ISaleUseCase, SaleService>();
        services.AddScoped<IInvoiceUseCase, InvoiceService>();
        services.AddScoped<IWasteUseCase, WasteService>();
        services.AddScoped<IBackupImportUseCase, BackupImportService>();

        return services;
    }

    /// <summary>
    /// Aplica migraciones pendientes de EF Core al arrancar cuando el proveedor es relacional.
    /// Permite desplegar sobre bases de datos vacías (p. ej. Supabase recién provisionado).
    /// </summary>
    public static async Task MigrateDatabaseAsync(this IServiceProvider services, CancellationToken ct = default)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (db.Database.IsRelational())
        {
            await db.Database.MigrateAsync(ct);
        }
    }
}
