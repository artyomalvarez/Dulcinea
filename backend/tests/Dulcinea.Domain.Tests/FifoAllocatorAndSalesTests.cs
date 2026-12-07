using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.Services;

namespace Dulcinea.Domain.Tests;

public sealed class FifoAllocatorAndSalesTests
{
    [Fact]
    public void Allocates_Fifo_Across_Multiple_Batches_And_Reverts_Exactly()
    {
        var businessId = Guid.NewGuid();
        var productId = Guid.NewGuid();

        var oldBatch = new ProductionBatch(
            Guid.NewGuid(), businessId, "LOTE-001", new DateOnly(2026, 11, 1),
            productId, "Galletas", 1m, 15m, 15m, 75m, 5m, unitsSold: 12m); // quedan 3

        var newBatch = new ProductionBatch(
            Guid.NewGuid(), businessId, "LOTE-002", new DateOnly(2026, 11, 2),
            productId, "Galletas", 1m, 15m, 15m, 75m, 5m, unitsSold: 0m); // quedan 15

        var lines = new[]
        {
            new SaleLine(productId, "Galletas", 10m, 5m, 12m, 120m, 7m)
        };

        var allocations = SalesService.AllocateAndConsumeBatches(lines, [newBatch, oldBatch]);

        Assert.Equal(2, allocations.Count);
        Assert.Equal(15m, oldBatch.UnitsSold);
        Assert.Equal(BatchStatus.Agotado, oldBatch.Status);
        Assert.Equal(7m, newBatch.UnitsSold);
        Assert.Equal(BatchStatus.Completado, newBatch.Status);

        var sale = new Sale(
            Guid.NewGuid(), businessId, "VTA-001", new DateOnly(2026, 11, 2),
            "Cliente Test", lines, 120m, 0m, 0m, 120m, 50m, 70m,
            PaymentMethod.Efectivo, PaymentStatus.Pagado, allocations);

        SalesService.RevertSaleAllocations(sale, [oldBatch, newBatch]);

        Assert.Equal(12m, oldBatch.UnitsSold);
        Assert.Equal(BatchStatus.Completado, oldBatch.Status);
        Assert.Equal(0m, newBatch.UnitsSold);
        Assert.Equal(BatchStatus.Completado, newBatch.Status);
    }

    [Fact]
    public void Throws_InsufficientStock_Without_Mutating_Any_Batch_When_Short()
    {
        var businessId = Guid.NewGuid();
        var productId = Guid.NewGuid();

        var batch = new ProductionBatch(
            Guid.NewGuid(), businessId, "LOTE-001", new DateOnly(2026, 11, 1),
            productId, "Pastel", 1m, 5m, 5m, 50m, 10m, unitsSold: 2m); // quedan 3

        var lines = new[]
        {
            new SaleLine(productId, "Pastel", 4m, 10m, 25m, 100m, 15m)
        };

        var ex = Assert.Throws<InsufficientStockException>(() =>
            SalesService.AllocateAndConsumeBatches(lines, [batch]));

        Assert.Equal("INSUFFICIENT_STOCK", ex.Code);
        Assert.Equal(2m, batch.UnitsSold); // sin mutación parcial
    }
}
