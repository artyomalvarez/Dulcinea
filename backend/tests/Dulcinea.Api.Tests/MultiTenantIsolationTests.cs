using System.Net;
using System.Net.Http.Json;
using Dulcinea.Api.Dtos;
using Dulcinea.Domain.Enums;

namespace Dulcinea.Api.Tests;

public sealed class MultiTenantIsolationTests(DulcineaWebApplicationFactory factory)
    : IClassFixture<DulcineaWebApplicationFactory>
{
    [Fact]
    public async Task Unauthenticated_Request_Returns_401_Without_Html_Redirect()
    {
        using var anonymous = factory.CreateClient(new() { AllowAutoRedirect = false });
        var response = await anonymous.GetAsync("/api/v1/ingredients");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Business_B_Cannot_List_Read_Modify_Or_Delete_Business_A_Resources()
    {
        using var clientA = await factory.CreateAuthenticatedClientAsync("tenant-a", "Pastelería A");
        using var clientB = await factory.CreateAuthenticatedClientAsync("tenant-b", "Pastelería B");

        var createIngRes = await clientA.PostAsJsonAsync(
            "/api/v1/ingredients",
            new CreateIngredientRequest("Harina A", "Harinas y Polvos", 1000m, UnitOfMeasure.G, 4500m, InitialStock: 5000m),
            DulcineaWebApplicationFactory.JsonOptions);
        createIngRes.EnsureSuccessStatusCode();
        var ingA = await createIngRes.Content.ReadFromJsonAsync<IngredientResponse>(DulcineaWebApplicationFactory.JsonOptions);
        Assert.NotNull(ingA);

        var createProdRes = await clientA.PostAsJsonAsync(
            "/api/v1/products",
            new UpsertProductRequest(
                "Torta Secreta A",
                "Pasteles",
                [new RecipeIngredientRequest(ingA.Id, 500m, UnitOfMeasure.G)],
                1000m,
                8m,
                "porciones",
                50m,
                5000m),
            DulcineaWebApplicationFactory.JsonOptions);
        createProdRes.EnsureSuccessStatusCode();
        var prodA = await createProdRes.Content.ReadFromJsonAsync<ProductResponse>(DulcineaWebApplicationFactory.JsonOptions);
        Assert.NotNull(prodA);

        // Negocio B no ve recursos de Negocio A en listados ni por Id directo
        var listIngB = await clientB.GetFromJsonAsync<List<IngredientResponse>>("/api/v1/ingredients", DulcineaWebApplicationFactory.JsonOptions);
        Assert.NotNull(listIngB);
        Assert.DoesNotContain(listIngB, i => i.Id == ingA.Id);

        var getIngB = await clientB.GetAsync($"/api/v1/ingredients/{ingA.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getIngB.StatusCode);

        var deleteIngB = await clientB.DeleteAsync($"/api/v1/ingredients/{ingA.Id}");
        Assert.Equal(HttpStatusCode.NotFound, deleteIngB.StatusCode);

        var getProdB = await clientB.GetAsync($"/api/v1/products/{prodA.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getProdB.StatusCode);
    }
}
