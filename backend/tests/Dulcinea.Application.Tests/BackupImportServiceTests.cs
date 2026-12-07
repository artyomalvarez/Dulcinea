using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Application.Services;
using Dulcinea.Domain.Entities;
using Moq;

namespace Dulcinea.Application.Tests;

public sealed class BackupImportServiceTests
{
    private static Mock<IUnitOfWork> CreatePassThroughUow()
    {
        var uow = new Mock<IUnitOfWork>();
        uow.Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task>>(), It.IsAny<CancellationToken>()))
            .Returns((Func<CancellationToken, Task> fn, CancellationToken ct) => fn(ct));
        return uow;
    }

    private static BackupImportService CreateSut(
        Guid businessId,
        Mock<IIngredientRepository>? ingredientRepo = null,
        Mock<IProductRepository>? productRepo = null,
        Mock<IProductionBatchRepository>? batchRepo = null,
        Mock<ISaleRepository>? saleRepo = null,
        Mock<IInvoiceRepository>? invoiceRepo = null,
        Mock<IUnitOfWork>? uow = null)
    {
        var currentBusiness = new Mock<ICurrentBusiness>();
        currentBusiness.SetupGet(x => x.BusinessId).Returns(businessId);

        var ingRepo = ingredientRepo ?? new Mock<IIngredientRepository>();
        ingRepo.Setup(r => r.GetAllAsync(It.IsAny<CancellationToken>())).ReturnsAsync([]);

        var prodRepo = productRepo ?? new Mock<IProductRepository>();
        prodRepo.Setup(r => r.GetAllAsync(It.IsAny<CancellationToken>())).ReturnsAsync([]);

        var sRepo = saleRepo ?? new Mock<ISaleRepository>();
        sRepo.Setup(r => r.GetAllAsync(It.IsAny<CancellationToken>())).ReturnsAsync([]);

        var clock = new Mock<IClock>();
        clock.SetupGet(c => c.Today).Returns(new DateOnly(2026, 12, 6));
        clock.SetupGet(c => c.UtcNow).Returns(new DateTimeOffset(2026, 12, 6, 12, 0, 0, TimeSpan.Zero));

        return new BackupImportService(
            currentBusiness.Object,
            Mock.Of<IBusinessRepository>(),
            ingRepo.Object,
            prodRepo.Object,
            (batchRepo ?? new Mock<IProductionBatchRepository>()).Object,
            sRepo.Object,
            (invoiceRepo ?? new Mock<IInvoiceRepository>()).Object,
            Mock.Of<IWasteRepository>(),
            Mock.Of<IInventoryLedger>(),
            (uow ?? CreatePassThroughUow()).Object,
            clock.Object);
    }

    [Fact]
    public async Task ImportAsync_Parses_Dulcecosto_Export_Remaps_Legacy_Ids_To_Linked_Guids()
    {
        var businessId = Guid.NewGuid();
        var savedIngredients = new List<Ingredient>();
        var savedProducts = new List<Product>();
        var savedBatches = new List<ProductionBatch>();

        var ingRepo = new Mock<IIngredientRepository>();
        ingRepo.Setup(r => r.AddAsync(It.IsAny<Ingredient>(), It.IsAny<CancellationToken>()))
            .Callback<Ingredient, CancellationToken>((i, _) => savedIngredients.Add(i))
            .Returns(Task.CompletedTask);

        var prodRepo = new Mock<IProductRepository>();
        prodRepo.Setup(r => r.AddAsync(It.IsAny<Product>(), It.IsAny<CancellationToken>()))
            .Callback<Product, CancellationToken>((p, _) => savedProducts.Add(p))
            .Returns(Task.CompletedTask);

        var batchRepo = new Mock<IProductionBatchRepository>();
        batchRepo.Setup(r => r.AddAsync(It.IsAny<ProductionBatch>(), It.IsAny<CancellationToken>()))
            .Callback<ProductionBatch, CancellationToken>((b, _) => savedBatches.Add(b))
            .Returns(Task.CompletedTask);

        var sut = CreateSut(businessId, ingRepo, prodRepo, batchRepo);

        const string json = """
        {
          "version": "1.0",
          "dulcecosto_ingredients_v3": [
            { "id": "legacy-ing-1", "name": "Harina", "category": "Harinas y Granos", "purchasePackageQuantity": 1000, "purchasePackageUnit": "g", "purchaseCost": 4500, "currentStock": 2000 }
          ],
          "dulcecosto_products_v1": [
            { "id": "legacy-prod-1", "name": "Galleta", "category": "Galletas", "ingredients": [{ "ingredientId": "legacy-ing-1", "name": "Harina", "quantity": 250, "recipeUnit": "g", "calculatedCost": 1125 }], "otherDirectCosts": 200, "batchYieldUnits": 10, "yieldUnitName": "pza", "suggestedMarginPercent": 50, "sellingPrice": 1500 }
          ],
          "dulcecosto_batches_v2": [
            { "id": "legacy-batch-1", "batchCode": "L-001", "date": "2026-12-01", "productId": "legacy-prod-1", "productName": "Galleta", "numberOfBatches": 1, "unitsPerBatch": 10, "totalUnitsProduced": 10, "totalSuppliesCost": 1325, "costPerUnit": 132.5, "unitsSold": 0, "status": "en_proceso" }
          ]
        }
        """;

        var result = await sut.ImportAsync(new ImportBackupCommand(json));

        Assert.True(result.Success);
        Assert.Equal(1, result.IngredientsImported);
        Assert.Equal(1, result.ProductsImported);
        Assert.Equal(1, result.BatchesImported);

        Assert.Single(savedIngredients);
        Assert.Single(savedProducts);
        Assert.Single(savedBatches);

        Assert.Equal(savedIngredients[0].Id, savedProducts[0].Ingredients[0].IngredientId);
        Assert.Equal(savedProducts[0].Id, savedBatches[0].ProductId);
    }

    [Fact]
    public async Task ImportAsync_DryRun_Validates_StoreV1_Without_Persisting()
    {
        var uow = CreatePassThroughUow();
        var ingRepo = new Mock<IIngredientRepository>();
        var sut = CreateSut(Guid.NewGuid(), ingRepo, uow: uow);

        const string storeV1Json = """
        {
          "state": {
            "business": { "businessName": "Mi Panadería", "tagline": "", "taxId": "", "ownerName": "", "phone": "", "whatsapp": "", "email": "", "address": "", "city": "", "currencySymbol": "$", "currencyCode": "COP", "defaultTaxRate": 19, "taxName": "IVA", "invoicePrefix": "MP", "nextInvoiceNumber": 4, "invoiceFooterMessage": "Gracias" },
            "ingredients": [
              { "id": "170001", "name": "Azúcar", "category": "Azúcares", "purchasePackageQuantity": 1000, "purchasePackageUnit": "g", "purchaseCost": 3800 }
            ]
          }
        }
        """;

        var summary = await sut.ImportAsync(new ImportBackupCommand(storeV1Json, DryRun: true));

        Assert.True(summary.DryRun);
        Assert.True(summary.Success);
        Assert.True(summary.BusinessImported);
        Assert.Equal(1, summary.IngredientsImported);
        ingRepo.Verify(r => r.AddAsync(It.IsAny<Ingredient>(), It.IsAny<CancellationToken>()), Times.Never);
        uow.Verify(u => u.ExecuteInTransactionAsync(It.IsAny<Func<CancellationToken, Task>>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ImportAsync_InvalidJson_Returns_Errors_Without_Throwing()
    {
        var sut = CreateSut(Guid.NewGuid());
        var summary = await sut.ImportAsync(new ImportBackupCommand("{ broken json"));

        Assert.False(summary.Success);
        Assert.NotEmpty(summary.Errors);
    }
}
