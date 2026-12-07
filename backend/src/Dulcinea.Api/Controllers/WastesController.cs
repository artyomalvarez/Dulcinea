using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/wastes")]
public sealed class WastesController(IWasteUseCase wasteUseCase) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<WasteResponse>>> GetAll(CancellationToken ct)
    {
        var items = await wasteUseCase.GetAllAsync(ct);
        return Ok(items.Select(w => w.ToResponse()).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<WasteResponse>> GetById(Guid id, CancellationToken ct)
    {
        var waste = await wasteUseCase.GetByIdAsync(id, ct);
        return Ok(waste.ToResponse());
    }

    [HttpPost]
    public async Task<ActionResult<WasteResponse>> Register(
        [FromBody] RegisterWasteRequest request,
        CancellationToken ct)
    {
        var created = await wasteUseCase.RegisterAsync(new RegisterWasteInput(
            request.Type,
            request.ItemId,
            request.ItemName,
            request.Quantity,
            request.Unit,
            request.Reason,
            request.Date,
            request.Notes), ct);

        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created.ToResponse());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await wasteUseCase.DeleteAsync(id, ct);
        return NoContent();
    }
}
