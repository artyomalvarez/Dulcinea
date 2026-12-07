using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/sales")]
public sealed class SalesController(ISaleUseCase saleUseCase) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<SaleResponse>>> GetAll(CancellationToken ct)
    {
        var items = await saleUseCase.GetAllAsync(ct);
        return Ok(items.Select(s => s.ToResponse()).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<SaleResponse>> GetById(Guid id, CancellationToken ct)
    {
        var sale = await saleUseCase.GetByIdAsync(id, ct);
        return Ok(sale.ToResponse());
    }

    [HttpPost]
    public async Task<ActionResult<SaleResponse>> Register(
        [FromBody] RegisterSaleRequest request,
        CancellationToken ct)
    {
        var idempotencyKey = ControllerExtensions.ResolveIdempotencyKey(Request, request.IdempotencyKey);
        var created = await saleUseCase.RegisterAsync(new RegisterSaleInput(
            request.CustomerName,
            request.Items.Select(i => new SaleLineInput(i.ProductId, i.Quantity, i.OverrideUnitPrice)).ToList(),
            request.PaymentMethod,
            request.PaymentStatus,
            request.TaxRatePercent,
            request.Date,
            request.CustomerPhone,
            request.CustomerEmail,
            request.Notes,
            idempotencyKey), ct);

        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created.ToResponse());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Cancel(Guid id, CancellationToken ct)
    {
        await saleUseCase.CancelAsync(id, ct);
        return NoContent();
    }
}
