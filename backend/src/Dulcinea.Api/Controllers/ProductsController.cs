using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/products")]
public sealed class ProductsController(IProductUseCase productUseCase) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductResponse>>> GetAll(CancellationToken ct)
    {
        var items = await productUseCase.GetAllAsync(ct);
        return Ok(items.Select(p => p.ToResponse()).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProductResponse>> GetById(Guid id, CancellationToken ct)
    {
        var item = await productUseCase.GetByIdAsync(id, ct);
        return Ok(item.ToResponse());
    }

    [HttpPost]
    public async Task<ActionResult<ProductResponse>> Create(
        [FromBody] UpsertProductRequest request,
        CancellationToken ct)
    {
        var created = await productUseCase.CreateAsync(MapInput(request), ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created.ToResponse());
    }

    [HttpPatch("{id:guid}")]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ProductResponse>> Update(
        Guid id,
        [FromBody] UpsertProductRequest request,
        CancellationToken ct)
    {
        var updated = await productUseCase.UpdateAsync(id, MapInput(request), ct);
        return Ok(updated.ToResponse());
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await productUseCase.DeleteAsync(id, ct);
        return NoContent();
    }

    private static UpsertProductInput MapInput(UpsertProductRequest request) =>
        new(
            request.Name,
            request.Category,
            request.Ingredients.Select(i => new RecipeIngredientInput(i.IngredientId, i.Quantity, i.RecipeUnit)).ToList(),
            request.OtherDirectCosts,
            request.BatchYieldUnits,
            request.YieldUnitName,
            request.SuggestedMarginPercent,
            request.SellingPrice,
            request.Description,
            request.Notes,
            request.ImageUrl);
}
