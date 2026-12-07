using Dulcinea.Domain.Entities;

namespace Dulcinea.Domain.Services;

public sealed record BatchAllocation(Guid BatchId, decimal Units, decimal UnitPrice);

public sealed record ItemAllocation(Guid ProductId, string ProductName, IReadOnlyList<BatchAllocation> Allocations, decimal MissingUnits);

public sealed record FifoAllocationResult(IReadOnlyList<ItemAllocation> Items, bool Covered);

/// <summary>
/// Asigna unidades vendidas a los lotes disponibles siguiendo orden FIFO (lotes más antiguos primero).
/// </summary>
public static class FifoAllocator
{
    public static FifoAllocationResult AllocateFifo(
        IEnumerable<(Guid ProductId, string ProductName, decimal Quantity, decimal UnitPrice)> requestedItems,
        IEnumerable<ProductionBatch> batches)
    {
        var remainingByBatch = batches.ToDictionary(b => b.Id, b => b.AvailableUnits);
        var sortedBatches = batches.OrderBy(b => b.Date).ThenBy(b => b.BatchCode).ToList();

        var resultItems = new List<ItemAllocation>();
        var allCovered = true;

        foreach (var item in requestedItems)
        {
            var remainingToAllocate = item.Quantity;
            var allocs = new List<BatchAllocation>();

            foreach (var batch in sortedBatches)
            {
                if (batch.ProductId != item.ProductId) continue;

                var avail = remainingByBatch[batch.Id];
                if (avail <= 0m) continue;

                var take = Math.Min(avail, remainingToAllocate);
                if (take > 0m)
                {
                    remainingByBatch[batch.Id] = avail - take;
                    remainingToAllocate -= take;
                    allocs.Add(new BatchAllocation(batch.Id, take, item.UnitPrice));
                }

                if (remainingToAllocate <= 0m) break;
            }

            if (remainingToAllocate > 0m)
                allCovered = false;

            resultItems.Add(new ItemAllocation(item.ProductId, item.ProductName, allocs, remainingToAllocate));
        }

        return new FifoAllocationResult(resultItems, allCovered);
    }
}
