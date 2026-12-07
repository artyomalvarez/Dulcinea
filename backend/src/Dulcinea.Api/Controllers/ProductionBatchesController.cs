using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/production-batches")]
public sealed class ProductionBatchesController(IProductionBatchUseCase batchUseCase) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductionBatchResponse>>> GetAll(CancellationToken ct)
    {
        var items = await batchUseCase.GetAllAsync(ct);
        return Ok(items.Select(b => b.ToResponse()).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProductionBatchResponse>> GetById(Guid id, CancellationToken ct)
    {
        var batch = await batchUseCase.GetByIdAsync(id, ct);
        return Ok(batch.ToResponse());
    }

    [HttpPost]
    public async Task<ActionResult<ProductionBatchResponse>> Register(
        [FromBody] RegisterProductionBatchRequest request,
        CancellationToken ct)
    {
        var idempotencyKey = ControllerExtensions.ResolveIdempotencyKey(Request, request.IdempotencyKey);
        var created = await batchUseCase.RegisterAsync(new RegisterProductionBatchInput(
            request.ProductId,
            request.NumberOfBatches,
            request.Date,
            request.Notes,
            idempotencyKey), ct);

        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created.ToResponse());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Cancel(Guid id, CancellationToken ct)
    {
        await batchUseCase.CancelAsync(id, ct);
        return NoContent();
    }
}
