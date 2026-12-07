using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.Services;

namespace Dulcinea.Application.Services;

public sealed class SaleService(
    ICurrentBusiness currentBusiness,
    IProductRepository productRepository,
    IProductionBatchRepository batchRepository,
    ISaleRepository saleRepository,
    IInvoiceRepository invoiceRepository,
    IBusinessRepository businessRepository,
    IInventoryLedger ledger,
    IIdempotencyStore idempotencyStore,
    IUnitOfWork unitOfWork,
    IClock clock) : ISaleUseCase
{
    private const string RegisterOperation = "sale:register";

    public Task<IReadOnlyList<Sale>> GetAllAsync(CancellationToken ct = default) =>
        saleRepository.GetAllAsync(ct);

    public async Task<Sale> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await saleRepository.GetByIdAsync(id, ct) ?? throw new NotFoundException("Venta", id.ToString());

    public async Task<Sale> RegisterAsync(RegisterSaleInput input, CancellationToken ct = default)
    {
        if (input.Items.Count == 0)
            throw new InvalidInputException(nameof(input.Items), "La venta debe incluir al menos un producto.");

        var replayed = await IdempotencyHelper.TryReplayAsync(
            idempotencyStore,
            RegisterOperation,
            input.IdempotencyKey,
            (existingId, token) => saleRepository.GetByIdAsync(existingId, token),
            ct);

        if (replayed is not null)
            return replayed;

        var businessId = currentBusiness.BusinessId;
        var saleDate = input.Date ?? clock.Today;

        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var innerReplay = await IdempotencyHelper.TryReplayAsync(
                idempotencyStore,
                RegisterOperation,
                input.IdempotencyKey,
                (existingId, t) => saleRepository.GetByIdAsync(existingId, t),
                token);
            if (innerReplay is not null)
                return innerReplay;

            var productIds = input.Items.Select(i => i.ProductId).Distinct().ToList();
            var products = await productRepository.GetByIdsAsync(productIds, token);
            var productMap = products.ToDictionary(p => p.Id);

            var lines = new List<SaleLine>(input.Items.Count);
            foreach (var item in input.Items)
            {
                if (item.Quantity <= 0m)
                    throw new InvalidInputException(nameof(item.Quantity), "La cantidad vendida debe ser mayor a 0.");

                if (!productMap.TryGetValue(item.ProductId, out var product))
                    throw new NotFoundException("Producto", item.ProductId.ToString());

                if (item.OverrideUnitPrice is < 0m)
                    throw new InvalidInputException(nameof(item.OverrideUnitPrice), "El precio unitario no puede ser negativo.");

                var metrics = CostCalculator.CalculateProductMetrics(product);
                var unitPrice = item.OverrideUnitPrice ?? product.SellingPrice;
                var lineTotals = SalesService.CalculateSaleItemTotals(item.Quantity, metrics.CostPerUnit, unitPrice);

                lines.Add(new SaleLine(
                    product.Id,
                    product.Name,
                    item.Quantity,
                    metrics.CostPerUnit,
                    unitPrice,
                    lineTotals.TotalPrice,
                    lineTotals.UnitProfit));
            }

            var availableBatches = await batchRepository.GetAvailableByProductIdsAsync(productIds, token);
            var allocations = SalesService.AllocateAndConsumeBatches(lines, availableBatches);

            foreach (var touchedBatchId in allocations.Select(a => a.BatchId).Distinct())
            {
                var batch = availableBatches.First(b => b.Id == touchedBatchId);
                await batchRepository.UpdateAsync(batch, token);
            }

            var profile = await businessRepository.GetAsync(businessId, token);
            var taxRate = input.TaxRatePercent ?? profile?.DefaultTaxRate ?? 0m;
            var saleTotals = SalesService.CalculateSaleTotals(lines, taxRate);

            var saleId = Guid.NewGuid();
            var saleNumber = $"V-{saleDate:yyyyMMdd}-{saleId.ToString("N")[..6].ToUpperInvariant()}";

            var sale = new Sale(
                saleId,
                businessId,
                saleNumber,
                saleDate,
                input.CustomerName,
                lines,
                saleTotals.Subtotal,
                taxRate,
                saleTotals.TaxAmount,
                saleTotals.TotalAmount,
                saleTotals.TotalCost,
                saleTotals.NetProfit,
                input.PaymentMethod,
                input.PaymentStatus,
                allocations,
                input.CustomerPhone,
                input.CustomerEmail,
                input.Notes);

            await saleRepository.AddAsync(sale, token);

            foreach (var allocation in allocations)
            {
                await ledger.AppendAsync(new InventoryMovement(
                    Guid.NewGuid(),
                    businessId,
                    MovementType.ExitSale,
                    saleDate,
                    clock.UtcNow,
                    allocation.Units,
                    "pza",
                    batchId: allocation.BatchId,
                    saleId: sale.Id,
                    unitCost: allocation.UnitPrice,
                    notes: $"Venta {sale.SaleNumber}"), token);
            }

            await IdempotencyHelper.RecordAsync(idempotencyStore, RegisterOperation, input.IdempotencyKey, sale.Id, token);
            await unitOfWork.SaveChangesAsync(token);
            return sale;
        }, ct);
    }

    public async Task CancelAsync(Guid id, CancellationToken ct = default)
    {
        var businessId = currentBusiness.BusinessId;

        await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var sale = await saleRepository.GetByIdAsync(id, token)
                ?? throw new NotFoundException("Venta", id.ToString());

            if (sale.InvoiceId.HasValue)
            {
                var linkedInvoice = await invoiceRepository.GetByIdAsync(sale.InvoiceId.Value, token);
                if (linkedInvoice is not null && linkedInvoice.Status != InvoiceStatus.Anulada)
                {
                    throw new BusinessRuleException(
                        "SALE_HAS_ACTIVE_INVOICE",
                        $"Debe anular la factura {linkedInvoice.InvoiceNumber} antes de cancelar esta venta.");
                }
            }

            var batchIds = sale.Allocations.Select(a => a.BatchId).Distinct().ToList();
            var batches = batchIds.Count == 0
                ? []
                : await batchRepository.GetByIdsAsync(batchIds, token);

            SalesService.RevertSaleAllocations(sale, batches);

            foreach (var batch in batches)
            {
                await batchRepository.UpdateAsync(batch, token);
            }

            foreach (var allocation in sale.Allocations)
            {
                await ledger.AppendAsync(new InventoryMovement(
                    Guid.NewGuid(),
                    businessId,
                    MovementType.Reversal,
                    clock.Today,
                    clock.UtcNow,
                    allocation.Units,
                    "pza",
                    batchId: allocation.BatchId,
                    saleId: sale.Id,
                    notes: $"Cancelación venta {sale.SaleNumber}"), token);
            }

            await saleRepository.DeleteAsync(sale, token);
            await unitOfWork.SaveChangesAsync(token);
        }, ct);
    }
}
