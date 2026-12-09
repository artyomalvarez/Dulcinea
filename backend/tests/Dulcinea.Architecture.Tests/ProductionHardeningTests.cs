using Dulcinea.Api.Controllers;
using Dulcinea.Api.Middleware;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Infrastructure;
using Dulcinea.Infrastructure.Identity;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace Dulcinea.Architecture.Tests;

public sealed class ProductionHardeningTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("Host=localhost;Port=5432;Database=dulcinea;Username=dulcinea;Password=dulcinea_dev")]
    public void AddInfrastructure_InProduction_Throws_When_ConnectionString_Is_Missing_Or_DevPlaceholder(string? conn)
    {
        var values = new Dictionary<string, string?>();
        if (conn is not null)
            values["ConnectionStrings:DefaultConnection"] = conn;

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(values)
            .Build();

        var services = new ServiceCollection();

        var ex = Assert.Throws<InvalidOperationException>(() =>
            services.AddInfrastructure(config, isDevelopment: false));

        Assert.Contains("ConnectionStrings:DefaultConnection", ex.Message);
    }

    [Fact]
    public void AddInfrastructure_InProduction_Disables_OpenRegistration_ByDefault_And_Configures_CrossSiteCookie()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = "Host=aws-0-us-east-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.demo;Password=super-secret",
                ["Auth:CrossSiteCookie"] = "true"
            })
            .Build();

        var services = new ServiceCollection();
        services.AddLogging();
        services.AddInfrastructure(config, isDevelopment: false);

        using var provider = services.BuildServiceProvider();
        var policy = provider.GetRequiredService<RegistrationPolicy>();
        Assert.False(policy.AllowOpenRegistration);

        var cookieOptionsMonitor = provider.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>();
        var cookieOptions = cookieOptionsMonitor.Get(IdentityConstants.ApplicationScheme);
        Assert.Equal(SameSiteMode.None, cookieOptions.Cookie.SameSite);
        Assert.Equal(CookieSecurePolicy.SameAsRequest, cookieOptions.Cookie.SecurePolicy);
    }

    [Fact]
    public void AuthController_Login_And_Register_Are_RateLimited()
    {
        var registerAttr = typeof(AuthController)
            .GetMethod(nameof(AuthController.Register))!
            .GetCustomAttributes(typeof(EnableRateLimitingAttribute), inherit: false)
            .OfType<EnableRateLimitingAttribute>()
            .SingleOrDefault();

        var loginAttr = typeof(AuthController)
            .GetMethod(nameof(AuthController.Login))!
            .GetCustomAttributes(typeof(EnableRateLimitingAttribute), inherit: false)
            .OfType<EnableRateLimitingAttribute>()
            .SingleOrDefault();

        Assert.NotNull(registerAttr);
        Assert.Equal("auth", registerAttr.PolicyName);
        Assert.NotNull(loginAttr);
        Assert.Equal("auth", loginAttr.PolicyName);
    }

    [Theory]
    [InlineData("REGISTRATION_DISABLED")]
    [InlineData("INVALID_INVITE_CODE")]
    public async Task GlobalExceptionHandler_Maps_Registration_Guards_To_403_Forbidden(string code)
    {
        var handler = new GlobalExceptionHandler(NullLogger<GlobalExceptionHandler>.Instance);
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        var handled = await handler.TryHandleAsync(
            context,
            new BusinessRuleException(code, "Registro restringido"),
            CancellationToken.None);

        Assert.True(handled);
        Assert.Equal(StatusCodes.Status403Forbidden, context.Response.StatusCode);
    }
}
