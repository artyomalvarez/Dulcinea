using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Application.Services;

public sealed class InvoiceService(
    ICurrentBusiness currentBusiness,
    IBusinessRepository businessRepository,
    IInvoiceRepository invoiceRepository,
    ISaleRepository saleRepository,
    IElectronicInvoiceProvider electronicInvoiceProvider,
    IIdempotencyStore idempotencyStore,
    IUnitOfWork unitOfWork,
    IClock clock) : IInvoiceUseCase
{
    private const string IssueOperation = "invoice:issue";

    public Task<IReadOnlyList<Invoice>> GetAllAsync(CancellationToken ct = default) =>
        invoiceRepository.GetAllAsync(ct);

    public async Task<Invoice> GetByIdAsync(Guid id, CancellationToken ct = default) =>
        await invoiceRepository.GetByIdAsync(id, ct) ?? throw new NotFoundException("Factura", id.ToString());

    public async Task<Invoice> IssueAsync(IssueInvoiceInput input, CancellationToken ct = default)
    {
        if (input.Items.Count == 0)
            throw new InvalidInputException(nameof(input.Items), "La factura debe contener al menos una partida.");

        var replayed = await IdempotencyHelper.TryReplayAsync(
            idempotencyStore,
            IssueOperation,
            input.IdempotencyKey,
            (existingId, token) => invoiceRepository.GetByIdAsync(existingId, token),
            ct);

        if (replayed is not null)
            return replayed;

        var businessId = currentBusiness.BusinessId;
        var issueDate = input.IssueDate ?? clock.Today;
        var dueDate = input.DueDate ?? issueDate;

        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var innerReplay = await IdempotencyHelper.TryReplayAsync(
                idempotencyStore,
                IssueOperation,
                input.IdempotencyKey,
                (existingId, t) => invoiceRepository.GetByIdAsync(existingId, t),
                token);
            if (innerReplay is not null)
                return innerReplay;

            var profile = await businessRepository.GetAsync(businessId, token)
                ?? throw new BusinessRuleException(
                    "BUSINESS_NOT_CONFIGURED",
                    "Debe configurar el perfil del negocio antes de emitir facturas.");

            var items = input.Items.Select(it =>
            {
                if (it.Quantity <= 0m)
                    throw new InvalidInputException(nameof(it.Quantity), "La cantidad debe ser mayor a 0.");
                if (it.UnitPrice < 0m)
                    throw new InvalidInputException(nameof(it.UnitPrice), "El precio unitario no puede ser negativo.");
                if (string.IsNullOrWhiteSpace(it.Description))
                    throw new InvalidInputException(nameof(it.Description), "La descripción es obligatoria.");

                var amount = Math.Round(it.Quantity * it.UnitPrice, 2, MidpointRounding.AwayFromZero);
                return new InvoiceItem(Guid.NewGuid(), it.Description.Trim(), it.Quantity, it.UnitPrice, amount);
            }).ToList();

            var invoiceNumber = profile.AllocateNextInvoiceNumber(issueDate.Year);
            var taxRate = input.TaxRatePercent ?? profile.DefaultTaxRate;

            var invoice = new Invoice(
                Guid.NewGuid(),
                businessId,
                invoiceNumber,
                issueDate,
                dueDate,
                profile.BusinessName,
                profile.TaxId,
                profile.Address,
                profile.Phone,
                profile.Email,
                input.CustomerName,
                items,
                taxRate,
                input.PaymentMethod,
                InvoiceStatus.Emitida,
                input.CustomerTaxId,
                input.CustomerAddress,
                input.CustomerPhone,
                input.CustomerEmail,
                input.Notes,
                input.SaleId);

            if (input.SaleId.HasValue)
            {
                var sale = await saleRepository.GetByIdAsync(input.SaleId.Value, token)
                    ?? throw new NotFoundException("Venta", input.SaleId.Value.ToString());
                sale.AttachInvoice(invoice.Id);
                await saleRepository.UpdateAsync(sale, token);
            }

            if (input.EmitElectronic)
            {
                var dianResult = await electronicInvoiceProvider.EmitAsync(invoice, token);
                invoice.SetElectronicResult(dianResult.Cufe, dianResult.Status);
            }

            await businessRepository.UpdateAsync(profile, token);
            await invoiceRepository.AddAsync(invoice, token);
            await IdempotencyHelper.RecordAsync(idempotencyStore, IssueOperation, input.IdempotencyKey, invoice.Id, token);
            await unitOfWork.SaveChangesAsync(token);

            return invoice;
        }, ct);
    }

    public async Task<Invoice> MarkAsPaidAsync(Guid id, CancellationToken ct = default)
    {
        var invoice = await GetByIdAsync(id, ct);
        invoice.MarkAsPaid();
        await invoiceRepository.UpdateAsync(invoice, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return invoice;
    }

    public async Task<Invoice> VoidAsync(Guid id, CancellationToken ct = default)
    {
        var invoice = await GetByIdAsync(id, ct);
        invoice.Void();
        await invoiceRepository.UpdateAsync(invoice, ct);
        await unitOfWork.SaveChangesAsync(ct);
        return invoice;
    }
}
