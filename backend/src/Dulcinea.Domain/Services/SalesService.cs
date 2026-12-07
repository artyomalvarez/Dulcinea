using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Services;

public sealed record SaleItemTotals(
    decimal TotalCost,
    decimal TotalPrice,
    decimal UnitProfit,
    decimal TotalProfit);

public sealed record SaleTotals(
    decimal Subtotal,
    decimal TaxAmount,
    decimal TotalAmount,
    decimal TotalCost,
    decimal NetProfit);

/// <summary>
/// Cálculos transaccionales de ventas y consumo/reversión exacta de lotes.
/// </summary>
public static class SalesService
{
    public static SaleItemTotals CalculateSaleItemTotals(decimal quantity, decimal unitCost, decimal unitPrice)
    {
        var totalCost = Math.Round(quantity * unitCost, 2, MidpointRounding.AwayFromZero);
        var totalPrice = Math.Round(quantity * unitPrice, 2, MidpointRounding.AwayFromZero);
        var unitProfit = Math.Round(unitPrice - unitCost, 2, MidpointRounding.AwayFromZero);
        var totalProfit = Math.Round(totalPrice - totalCost, 2, MidpointRounding.AwayFromZero);

        return new SaleItemTotals(totalCost, totalPrice, unitProfit, totalProfit);
    }

    public static SaleTotals CalculateSaleTotals(IEnumerable<SaleLine> items, decimal taxRatePercent = 0m)
    {
        decimal subtotal = 0m;
        decimal totalCost = 0m;

        foreach (var item in items)
        {
            var totals = CalculateSaleItemTotals(item.Quantity, item.UnitCost, item.UnitPrice);
            subtotal += totals.TotalPrice;
            totalCost += totals.TotalCost;
        }

        subtotal = Math.Round(subtotal, 2, MidpointRounding.AwayFromZero);
        totalCost = Math.Round(totalCost, 2, MidpointRounding.AwayFromZero);
        var netProfit = Math.Round(subtotal - totalCost, 2, MidpointRounding.AwayFromZero);
        var safeTaxRate = taxRatePercent > 0m ? taxRatePercent : 0m;
        var taxAmount = Math.Round(subtotal * (safeTaxRate / 100m), 2, MidpointRounding.AwayFromZero);
        var totalAmount = Math.Round(subtotal + taxAmount, 2, MidpointRounding.AwayFromZero);

        return new SaleTotals(subtotal, taxAmount, totalAmount, totalCost, netProfit);
    }

    /// <summary>
    /// Valida cobertura FIFO completa y consume unidades de los lotes asignados.
    /// Si falta stock para cualquier producto, lanza InsufficientStockException sin mutar los lotes.
    /// </summary>
    public static IReadOnlyList<SaleAllocation> AllocateAndConsumeBatches(
        IEnumerable<SaleLine> lines,
        IReadOnlyCollection<ProductionBatch> batches)
    {
        var requested = lines.Select(l => (l.ProductId, l.ProductName, l.Quantity, l.UnitPrice)).ToList();
        var fifo = FifoAllocator.AllocateFifo(requested, batches);

        if (!fifo.Covered)
        {
            var firstShort = fifo.Items.First(i => i.MissingUnits > 0m);
            var requiredQty = requested.First(r => r.ProductId == firstShort.ProductId).Quantity;
            var availableQty = requiredQty - firstShort.MissingUnits;
            throw new InsufficientStockException(firstShort.ProductName, requiredQty, availableQty);
        }

        var batchLookup = batches.ToDictionary(b => b.Id);
        var allocations = new List<SaleAllocation>();

        foreach (var item in fifo.Items)
        {
            foreach (var alloc in item.Allocations)
            {
                batchLookup[alloc.BatchId].ConsumeUnits(alloc.Units);
                allocations.Add(new SaleAllocation(alloc.BatchId, alloc.Units, alloc.UnitPrice));
            }
        }

        return allocations;
    }

    /// <summary>
    /// Revierte exactamente las asignaciones guardadas en la venta al cancelarla/eliminarla.
    /// </summary>
    public static void RevertSaleAllocations(
        Sale sale,
        IReadOnlyCollection<ProductionBatch> batches)
    {
        var batchLookup = batches.ToDictionary(b => b.Id);

        foreach (var allocation in sale.Allocations)
        {
            if (batchLookup.TryGetValue(allocation.BatchId, out var batch))
            {
                batch.RestoreUnits(allocation.Units);
            }
        }
    }
}
