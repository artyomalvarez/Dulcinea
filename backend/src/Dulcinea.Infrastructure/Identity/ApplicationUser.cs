using Microsoft.AspNetCore.Identity;

namespace Dulcinea.Infrastructure.Identity;

public sealed class ApplicationUser : IdentityUser<Guid>
{
    public Guid BusinessId { get; set; }
    public string DisplayName { get; set; } = string.Empty;
}
