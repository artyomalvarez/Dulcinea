using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/invoices")]
public sealed class InvoicesController(IInvoiceUseCase invoiceUseCase) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<InvoiceResponse>>> GetAll(CancellationToken ct)
    {
        var items = await invoiceUseCase.GetAllAsync(ct);
        return Ok(items.Select(i => i.ToResponse()).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<InvoiceResponse>> GetById(Guid id, CancellationToken ct)
    {
        var invoice = await invoiceUseCase.GetByIdAsync(id, ct);
        return Ok(invoice.ToResponse());
    }

    [HttpPost]
    public async Task<ActionResult<InvoiceResponse>> Issue(
        [FromBody] IssueInvoiceRequest request,
        CancellationToken ct)
    {
        var idempotencyKey = ControllerExtensions.ResolveIdempotencyKey(Request, request.IdempotencyKey);
        var issued = await invoiceUseCase.IssueAsync(new IssueInvoiceInput(
            request.CustomerName,
            request.Items.Select(it => new InvoiceItemInput(it.Description, it.Quantity, it.UnitPrice)).ToList(),
            request.PaymentMethod,
            request.IssueDate,
            request.DueDate,
            request.TaxRatePercent,
            request.CustomerTaxId,
            request.CustomerAddress,
            request.CustomerPhone,
            request.CustomerEmail,
            request.Notes,
            request.SaleId,
            request.EmitElectronic,
            idempotencyKey), ct);

        return CreatedAtAction(nameof(GetById), new { id = issued.Id }, issued.ToResponse());
    }

    [HttpPost("{id:guid}/pay")]
    public async Task<ActionResult<InvoiceResponse>> MarkAsPaid(Guid id, CancellationToken ct)
    {
        var invoice = await invoiceUseCase.MarkAsPaidAsync(id, ct);
        return Ok(invoice.ToResponse());
    }

    [HttpPost("{id:guid}/void")]
    public async Task<ActionResult<InvoiceResponse>> Void(Guid id, CancellationToken ct)
    {
        var invoice = await invoiceUseCase.VoidAsync(id, ct);
        return Ok(invoice.ToResponse());
    }
}
