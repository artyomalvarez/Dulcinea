using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.Out;

public interface IIngredientRepository
{
    Task<IReadOnlyList<Ingredient>> GetAllAsync(CancellationToken ct = default);
    Task<Ingredient?> GetByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<Ingredient>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct = default);
    Task AddAsync(Ingredient ingredient, CancellationToken ct = default);
    Task UpdateAsync(Ingredient ingredient, CancellationToken ct = default);
    Task DeleteAsync(Ingredient ingredient, CancellationToken ct = default);
}
