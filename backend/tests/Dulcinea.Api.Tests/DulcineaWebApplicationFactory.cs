using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Dulcinea.Api.Dtos;
using Dulcinea.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Testcontainers.PostgreSql;

namespace Dulcinea.Api.Tests;

[CollectionDefinition("ApiE2E")]
public sealed class ApiE2ECollection : ICollectionFixture<DulcineaWebApplicationFactory>;

public sealed class DulcineaWebApplicationFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private PostgreSqlContainer? _postgresContainer;
    private string _connectionString = string.Empty;

    public static readonly JsonSerializerOptions JsonOptions = CreateJsonOptions();

    private static JsonSerializerOptions CreateJsonOptions()
    {
        var opts = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        opts.Converters.Add(new JsonStringEnumConverter());
        return opts;
    }

    public async Task InitializeAsync()
    {
        var externalConnection = Environment.GetEnvironmentVariable("DULCINEA_TEST_POSTGRES");
        if (!string.IsNullOrWhiteSpace(externalConnection))
        {
            _connectionString = externalConnection;
        }
        else
        {
            _postgresContainer = new PostgreSqlBuilder("postgres:17-alpine")
                .WithDatabase("dulcinea_test")
                .WithUsername("dulcinea")
                .WithPassword("dulcinea_test")
                .Build();

            await _postgresContainer.StartAsync();
            _connectionString = _postgresContainer.GetConnectionString();
        }

        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.MigrateAsync();
    }

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        if (_postgresContainer is not null)
        {
            await _postgresContainer.DisposeAsync();
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:DefaultConnection", _connectionString);
        builder.ConfigureServices(services =>
        {
            var descriptors = services
                .Where(d => d.ServiceType == typeof(DbContextOptions<AppDbContext>)
                         || d.ServiceType == typeof(DbContextOptions))
                .ToList();
            foreach (var d in descriptors)
            {
                services.Remove(d);
            }

            services.AddDbContext<AppDbContext>(options => options.UseNpgsql(_connectionString));
        });
    }

    public async Task<HttpClient> CreateAuthenticatedClientAsync(string emailPrefix, string businessName)
    {
        var client = CreateClient(new WebApplicationFactoryClientOptions
        {
            HandleCookies = true,
            AllowAutoRedirect = false
        });

        var email = $"{emailPrefix}-{Guid.NewGuid():N}@dulcinea.test";
        var registerRes = await client.PostAsJsonAsync(
            "/api/v1/auth/register",
            new RegisterRequest(email, "Dulcinea2026!", "Owner Test", businessName),
            JsonOptions);
        registerRes.EnsureSuccessStatusCode();
        return client;
    }
}
