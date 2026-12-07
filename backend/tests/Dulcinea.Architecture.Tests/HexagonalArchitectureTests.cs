using Dulcinea.Domain.Exceptions;
using NetArchTest.Rules;

namespace Dulcinea.Architecture.Tests;

public sealed class HexagonalArchitectureTests
{
    private const string DomainNamespace = "Dulcinea.Domain";
    private const string ApplicationNamespace = "Dulcinea.Application";
    private const string InfrastructureNamespace = "Dulcinea.Infrastructure";
    private const string ApiNamespace = "Dulcinea.Api";

    [Fact]
    public void Domain_Must_Not_Depend_On_Outer_Layers_Or_Frameworks()
    {
        var result = Types.InAssembly(typeof(DomainException).Assembly)
            .ShouldNot()
            .HaveDependencyOnAny(
                ApplicationNamespace,
                InfrastructureNamespace,
                ApiNamespace,
                "Microsoft.EntityFrameworkCore",
                "Microsoft.AspNetCore",
                "Npgsql")
            .GetResult();

        Assert.True(result.IsSuccessful, $"Violaciones en Domain: {string.Join(", ", result.FailingTypeNames ?? [])}");
    }

    [Fact]
    public void Application_Must_Not_Depend_On_Infrastructure_Or_Api()
    {
        var result = Types.InAssembly(typeof(Dulcinea.Application.AssemblyReference).Assembly)
            .ShouldNot()
            .HaveDependencyOnAny(InfrastructureNamespace, ApiNamespace)
            .GetResult();

        Assert.True(result.IsSuccessful, $"Violaciones en Application: {string.Join(", ", result.FailingTypeNames ?? [])}");
    }

    [Fact]
    public void Infrastructure_Must_Not_Depend_On_Api()
    {
        var result = Types.InAssembly(typeof(Dulcinea.Infrastructure.AssemblyReference).Assembly)
            .ShouldNot()
            .HaveDependencyOn(ApiNamespace)
            .GetResult();

        Assert.True(result.IsSuccessful, $"Violaciones en Infrastructure: {string.Join(", ", result.FailingTypeNames ?? [])}");
    }
}
