using System.Net;
using System.Net.Http.Json;
using Dulcinea.Api.Dtos;
using Dulcinea.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Tests;

public sealed class ProductionSalesAndInvoicingE2ETests(DulcineaWebApplicationFactory factory)
    : IClassFixture<DulcineaWebApplicationFactory>
{
    [Fact]
    public async Task EndToEnd_Production_Sale_Invoice_Dian_Void_And_Exact_Reversal()
    {
        using var client = await factory.CreateAuthenticatedClientAsync("e2e", "Dulcinea E2E");

        // 1. Insumo inicial: 2000g harina
        var ingRes = await client.PostAsJsonAsync(
            "/api/v1/ingredients",
            new CreateIngredientRequest("Harina Especial", "Harinas y Polvos", 1000m, UnitOfMeasure.G, 4000m, InitialStock: 2000m),
            DulcineaWebApplicationFactory.JsonOptions);
        ingRes.EnsureSuccessStatusCode();
        var ing = (await ingRes.Content.ReadFromJsonAsync<IngredientResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        // 2. Producto: usa 500g por lote de 10 unidades
        var prodRes = await client.PostAsJsonAsync(
            "/api/v1/products",
            new UpsertProductRequest(
                "Rol Clásico",
                "Panadería",
                [new RecipeIngredientRequest(ing.Id, 500m, UnitOfMeasure.G)],
                1000m,
                10m,
                "pza",
                50m,
                2500m),
            DulcineaWebApplicationFactory.JsonOptions);
        prodRes.EnsureSuccessStatusCode();
        var prod = (await prodRes.Content.ReadFromJsonAsync<ProductResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        // 3. Producir 1 lote -> descuenta 500g (quedan 1500g)
        var batchRes = await client.PostAsJsonAsync(
            "/api/v1/production-batches",
            new RegisterProductionBatchRequest(prod.Id, 1m),
            DulcineaWebApplicationFactory.JsonOptions);
        batchRes.EnsureSuccessStatusCode();
        var batch = (await batchRes.Content.ReadFromJsonAsync<ProductionBatchResponse>(DulcineaWebApplicationFactory.JsonOptions))!;

        var ingAfterBatch = await client.GetFromJsonAsync<IngredientResponse>($"/api/v1/ingredients/{ing.Id}", DulcineaWebApplicationFactory.JsonOptions);
        Assert.Equal(1500m, ingAfterBatch!.CurrentStock);

        // 4. Intentar vender 15 unidades (solo hay 10) -> 409 INSUFFICIENT_STOCK sin tocar lote
        var overSaleRes = await client.PostAsJsonAsync(
            "/api/v1/sales",
            new RegisterSaleRequest("Cliente", [new SaleLineRequest(prod.Id, 15m)]),
            DulcineaWebApplicationFactory.JsonOptions);
        Assert.Equal(HttpStatusCode.Conflict, overSaleRes.StatusCode);
        var overProblem = await overSaleRes.Content.ReadFromJsonAsync<ProblemDetails>(DulcineaWebApplicationFactory.JsonOptions);
        Assert.Equal("INSUFFICIENT_STOCK", overProblem?.Type);

        // 5. Vender 4 unidades -> quedan 6
        var saleRes = await client.PostAsJsonAsync(
            "/api/v1/sales",
            new RegisterSaleRequest("Elena", [new SaleLineRequest(prod.Id, 4m)]),
            DulcineaWebApplicationFactory.JsonOptions);
        saleRes.EnsureSuccessStatusCode();
        var sale = (await saleRes.Content.ReadFromJsonAsync<SaleResponse>(DulcineaWebApplicationFactory.JsonOptions))!;
        Assert.Equal(10000m, sale.Subtotal);

        // 6. Bloquear cancelación de lote si ya tiene ventas
        var blockedCancelBatch = await client.DeleteAsync($"/api/v1/production-batches/{batch.Id}");
        Assert.Equal(HttpStatusCode.UnprocessableEntity, blockedCancelBatch.StatusCode);

        // 7. Emitir factura vinculada a la venta con puerto DIAN y anular sin reutilizar número
        var inv1Res = await client.PostAsJsonAsync(
            "/api/v1/invoices",
            new IssueInvoiceRequest(
                "Elena",
                [new InvoiceItemRequest("Rol Clásico", 4m, 2500m)],
                SaleId: sale.Id,
                EmitElectronic: true),
            DulcineaWebApplicationFactory.JsonOptions);
        inv1Res.EnsureSuccessStatusCode();
        var inv1 = (await inv1Res.Content.ReadFromJsonAsync<InvoiceResponse>(DulcineaWebApplicationFactory.JsonOptions))!;
        Assert.EndsWith("-001", inv1.InvoiceNumber);
        Assert.NotNull(inv1.ElectronicCufe);

        var voidRes = await client.PostAsync($"/api/v1/invoices/{inv1.Id}/void", null);
        voidRes.EnsureSuccessStatusCode();
        var voided = (await voidRes.Content.ReadFromJsonAsync<InvoiceResponse>(DulcineaWebApplicationFactory.JsonOptions))!;
        Assert.Equal(InvoiceStatus.Anulada, voided.Status);

        var inv2Res = await client.PostAsJsonAsync(
            "/api/v1/invoices",
            new IssueInvoiceRequest("Elena", [new InvoiceItemRequest("Rol Clásico", 1m, 2500m)]),
            DulcineaWebApplicationFactory.JsonOptions);
        inv2Res.EnsureSuccessStatusCode();
        var inv2 = (await inv2Res.Content.ReadFromJsonAsync<InvoiceResponse>(DulcineaWebApplicationFactory.JsonOptions))!;
        Assert.EndsWith("-002", inv2.InvoiceNumber);

        // 8. Cancelar venta (factura ya anulada) -> restaura 4 unidades al lote
        var cancelSaleRes = await client.DeleteAsync($"/api/v1/sales/{sale.Id}");
        Assert.Equal(HttpStatusCode.NoContent, cancelSaleRes.StatusCode);

        var batchAfterSaleCancel = await client.GetFromJsonAsync<ProductionBatchResponse>($"/api/v1/production-batches/{batch.Id}", DulcineaWebApplicationFactory.JsonOptions);
        Assert.Equal(10m, batchAfterSaleCancel!.AvailableUnits);

        // 9. Cancelar lote ahora que no tiene ventas -> restaura 500g de harina (vuelve a 2000g)
        var cancelBatchRes = await client.DeleteAsync($"/api/v1/production-batches/{batch.Id}");
        Assert.Equal(HttpStatusCode.NoContent, cancelBatchRes.StatusCode);

        var ingAfterCancel = await client.GetFromJsonAsync<IngredientResponse>($"/api/v1/ingredients/{ing.Id}", DulcineaWebApplicationFactory.JsonOptions);
        Assert.Equal(2000m, ingAfterCancel!.CurrentStock);
    }
}
