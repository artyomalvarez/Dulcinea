using Dulcinea.Application.Ports.Out;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Dulcinea.Infrastructure.Persistence;

internal sealed class DesignTimeCurrentBusiness : ICurrentBusiness
{
    public Guid BusinessId => Guid.Empty;
}

public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<AppDbContext>();
        var connectionString = Environment.GetEnvironmentVariable("DULCINEA_CONNECTION_STRING")
            ?? "Host=localhost;Port=5432;Database=dulcinea;Username=dulcinea;Password=dulcinea_dev";

        optionsBuilder.UseNpgsql(connectionString);
        return new AppDbContext(optionsBuilder.Options, new DesignTimeCurrentBusiness());
    }
}
