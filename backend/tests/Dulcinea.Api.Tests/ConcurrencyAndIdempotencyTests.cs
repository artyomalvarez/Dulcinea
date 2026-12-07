using System.Net;
using System.Net.Http.Json;
using Dulcinea.Api.Dtos;
using Dulcinea.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Tests;

public sealed class ConcurrencyAndIdempotencyTests(DulcineaWebApplicationFactory factory)
    : IClassFixture<DulcineaWebApplicationFactory>
{
    private async Task<(IngredientResponse Ingredient, ProductResponse Product)> SeedProductAsync(
        HttpClient client,
        decimal initialIngredientStock = 10000m)
    {
        var ingRes = await client.PostAsJsonAsync(
            "/api/v1/ingredients",
            new CreateIngredientRequest("Harina", "Harinas y Polvos", 1000m, UnitOfMeasure.G, 4000m, InitialStock: initialIngredientStock),
            DulcineaWebApplicationFactory.JsonOptions);
        ingRes.EnsureSuccessStatusCode();
        var ing = (await ingRes.Content.ReadFromJsonAsync<IngredientResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        var prodRes = await client.PostAsJsonAsync(
            "/api/v1/products",
            new UpsertProductRequest(
                "Cupcake",
                "Cupcakes",
                [new RecipeIngredientRequest(ing.Id, 500m, UnitOfMeasure.G)],
                500m,
                5m,
                "pza",
                50m,
                4000m),
            DulcineaWebApplicationFactory.JsonOptions);
        prodRes.EnsureSuccessStatusCode();
        var prod = (await prodRes.Content.ReadFromJsonAsync<ProductResponse>(DulcineaWebApplicationFactory.JsonOptions))!;
        return (ing, prod);
    }

    [Fact]
    public async Task ProductionBatch_IdempotencyKey_In_Post_Body_Prevents_Duplicate_Deduction()
    {
        using var client = await factory.CreateAuthenticatedClientAsync("idem-body", "Dulce Body");
        var (ing, prod) = await SeedProductAsync(client, initialIngredientStock: 3000m);

        var body = new RegisterProductionBatchRequest(prod.Id, 1m, IdempotencyKey: "body-key-001");

        var first = await client.PostAsJsonAsync("/api/v1/production-batches", body, DulcineaWebApplicationFactory.JsonOptions);
        first.EnsureSuccessStatusCode();
        var firstBatch = (await first.Content.ReadFromJsonAsync<ProductionBatchResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        var second = await client.PostAsJsonAsync("/api/v1/production-batches", body, DulcineaWebApplicationFactory.JsonOptions);
        second.EnsureSuccessStatusCode();
        var secondBatch = (await second.Content.ReadFromJsonAsync<ProductionBatchResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        Assert.Equal(firstBatch.Id, secondBatch.Id);

        var updatedIng = await client.GetFromJsonAsync<IngredientResponse>($"/api/v1/ingredients/{ing.Id}", DulcineaWebApplicationFactory.JsonOptions);
        Assert.NotNull(updatedIng);
        Assert.Equal(2500m, updatedIng.CurrentStock);
    }

    [Fact]
    public async Task Sale_IdempotencyKey_In_Http_Header_Prevents_Double_Consumption()
    {
        using var client = await factory.CreateAuthenticatedClientAsync("idem-hdr", "Dulce Header");
        var (_, prod) = await SeedProductAsync(client);

        var batchRes = await client.PostAsJsonAsync(
            "/api/v1/production-batches",
            new RegisterProductionBatchRequest(prod.Id, 1m),
            DulcineaWebApplicationFactory.JsonOptions);
        batchRes.EnsureSuccessStatusCode();
        var batch = (await batchRes.Content.ReadFromJsonAsync<ProductionBatchResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        var req1 = new HttpRequestMessage(HttpMethod.Post, "/api/v1/sales")
        {
            Content = JsonContent.Create(
                new RegisterSaleRequest("Cliente 1", [new SaleLineRequest(prod.Id, 2m)]),
                options: DulcineaWebApplicationFactory.JsonOptions)
        };
        req1.Headers.Add("Idempotency-Key", "hdr-sale-001");

        var req2 = new HttpRequestMessage(HttpMethod.Post, "/api/v1/sales")
        {
            Content = JsonContent.Create(
                new RegisterSaleRequest("Cliente 1", [new SaleLineRequest(prod.Id, 2m)]),
                options: DulcineaWebApplicationFactory.JsonOptions)
        };
        req2.Headers.Add("Idempotency-Key", "hdr-sale-001");

        var res1 = await client.SendAsync(req1);
        res1.EnsureSuccessStatusCode();
        var sale1 = (await res1.Content.ReadFromJsonAsync<SaleResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        var res2 = await client.SendAsync(req2);
        res2.EnsureSuccessStatusCode();
        var sale2 = (await res2.Content.ReadFromJsonAsync<SaleResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        Assert.Equal(sale1.Id, sale2.Id);

        var refreshedBatch = await client.GetFromJsonAsync<ProductionBatchResponse>(
            $"/api/v1/production-batches/{batch.Id}",
            DulcineaWebApplicationFactory.JsonOptions);
        Assert.NotNull(refreshedBatch);
        Assert.Equal(3m, refreshedBatch.AvailableUnits);
    }

    [Fact]
    public async Task Concurrent_Sales_For_Last_Stock_Allow_Only_One_And_Return_409_Conflict()
    {
        using var client1 = await factory.CreateAuthenticatedClientAsync("race", "Dulce Race");
        var (_, prod) = await SeedProductAsync(client1);

        var batchRes = await client1.PostAsJsonAsync(
            "/api/v1/production-batches",
            new RegisterProductionBatchRequest(prod.Id, 1m), // 5 unidades producidas
            DulcineaWebApplicationFactory.JsonOptions);
        batchRes.EnsureSuccessStatusCode();
        var batch = (await batchRes.Content.ReadFromJsonAsync<ProductionBatchResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        var saleRequest = new RegisterSaleRequest("Comprador", [new SaleLineRequest(prod.Id, 4m)]);

        var t1 = client1.PostAsJsonAsync("/api/v1/sales", saleRequest, DulcineaWebApplicationFactory.JsonOptions);
        var t2 = client1.PostAsJsonAsync("/api/v1/sales", saleRequest, DulcineaWebApplicationFactory.JsonOptions);
        var responses = await Task.WhenAll(t1, t2);

        var createdCount = responses.Count(r => r.StatusCode == HttpStatusCode.Created);
        var conflictResponses = responses.Where(r => r.StatusCode == HttpStatusCode.Conflict).ToList();

        Assert.Equal(1, createdCount);
        Assert.Single(conflictResponses);

        var problem = await conflictResponses[0].Content.ReadFromJsonAsync<ProblemDetails>(DulcineaWebApplicationFactory.JsonOptions);
        Assert.NotNull(problem);
        Assert.Contains(problem.Type, new[] { "INSUFFICIENT_STOCK", "CONCURRENCY" });

        var refreshedBatch = await client1.GetFromJsonAsync<ProductionBatchResponse>(
            $"/api/v1/production-batches/{batch.Id}",
            DulcineaWebApplicationFactory.JsonOptions);
        Assert.NotNull(refreshedBatch);
        Assert.Equal(1m, refreshedBatch.AvailableUnits);
    }
}
