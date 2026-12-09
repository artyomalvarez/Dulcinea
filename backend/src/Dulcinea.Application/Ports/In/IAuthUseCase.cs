namespace Dulcinea.Application.Ports.In;

public sealed record RegisterAccountInput(
    string Email,
    string Password,
    string DisplayName,
    string BusinessName,
    string? InviteCode = null);

public sealed record LoginInput(
    string Email,
    string Password);

public sealed record AuthenticatedUser(
    Guid UserId,
    Guid BusinessId,
    string Email,
    string DisplayName);

public interface IAuthUseCase
{
    Task<AuthenticatedUser> RegisterAsync(RegisterAccountInput input, CancellationToken ct = default);
    Task<AuthenticatedUser> LoginAsync(LoginInput input, CancellationToken ct = default);
    Task LogoutAsync(CancellationToken ct = default);
    Task<AuthenticatedUser> GetCurrentUserAsync(CancellationToken ct = default);
}
