using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/ingredients")]
public sealed class IngredientsController(IIngredientUseCase ingredientUseCase) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<IngredientResponse>>> GetAll(CancellationToken ct)
    {
        var items = await ingredientUseCase.GetAllAsync(ct);
        return Ok(items.Select(i => i.ToResponse()).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<IngredientResponse>> GetById(Guid id, CancellationToken ct)
    {
        var item = await ingredientUseCase.GetByIdAsync(id, ct);
        return Ok(item.ToResponse());
    }

    [HttpPost]
    public async Task<ActionResult<IngredientResponse>> Create(
        [FromBody] CreateIngredientRequest request,
        CancellationToken ct)
    {
        var created = await ingredientUseCase.CreateAsync(new CreateIngredientInput(
            request.Name,
            request.Category,
            request.PurchasePackageQuantity,
            request.PurchasePackageUnit,
            request.PurchaseCost,
            request.InitialStock,
            request.MinStockAlert,
            request.Notes), ct);

        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created.ToResponse());
    }

    [HttpPatch("{id:guid}")]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<IngredientResponse>> Update(
        Guid id,
        [FromBody] UpdateIngredientRequest request,
        CancellationToken ct)
    {
        var updated = await ingredientUseCase.UpdateAsync(id, new UpdateIngredientInput(
            request.Name,
            request.Category,
            request.PurchasePackageQuantity,
            request.PurchasePackageUnit,
            request.PurchaseCost,
            request.MinStockAlert,
            request.Notes), ct);

        return Ok(updated.ToResponse());
    }

    [HttpPost("{id:guid}/adjust-stock")]
    public async Task<ActionResult<IngredientResponse>> AdjustStock(
        Guid id,
        [FromBody] AdjustIngredientStockRequest request,
        CancellationToken ct)
    {
        var updated = await ingredientUseCase.AdjustStockAsync(
            id,
            new AdjustIngredientStockInput(request.DeltaQuantity, request.Notes),
            ct);
        return Ok(updated.ToResponse());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await ingredientUseCase.DeleteAsync(id, ct);
        return NoContent();
    }

    [HttpGet("movements")]
    public async Task<ActionResult<IReadOnlyList<InventoryMovementResponse>>> GetMovements(
        [FromQuery] Guid? ingredientId,
        CancellationToken ct)
    {
        var movements = await ingredientUseCase.GetMovementsAsync(ingredientId, ct);
        return Ok(movements.Select(m => m.ToResponse()).ToList());
    }
}
