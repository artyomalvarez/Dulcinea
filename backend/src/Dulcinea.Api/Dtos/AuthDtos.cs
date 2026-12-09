using System.ComponentModel.DataAnnotations;

namespace Dulcinea.Api.Dtos;

public sealed record RegisterRequest(
    [Required, EmailAddress] string Email,
    [Required, MinLength(8)] string Password,
    [Required] string DisplayName,
    [Required] string BusinessName,
    string? InviteCode = null);

public sealed record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password);

public sealed record AuthUserResponse(
    Guid UserId,
    Guid BusinessId,
    string Email,
    string DisplayName);
