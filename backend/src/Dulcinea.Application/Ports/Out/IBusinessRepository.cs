using Dulcinea.Domain.Entities;

namespace Dulcinea.Application.Ports.Out;

public interface IBusinessRepository
{
    Task<BusinessProfile?> GetAsync(Guid businessId, CancellationToken ct = default);
    Task AddAsync(BusinessProfile profile, CancellationToken ct = default);
    Task UpdateAsync(BusinessProfile profile, CancellationToken ct = default);
}
