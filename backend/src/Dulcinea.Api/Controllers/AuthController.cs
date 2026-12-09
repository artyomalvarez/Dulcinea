using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController(IAuthUseCase authUseCase) : ControllerBase
{
    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthUserResponse>> Register(
        [FromBody] RegisterRequest request,
        CancellationToken ct)
    {
        var user = await authUseCase.RegisterAsync(
            new RegisterAccountInput(
                request.Email,
                request.Password,
                request.DisplayName,
                request.BusinessName,
                request.InviteCode),
            ct);
        return Created("/api/v1/auth/me", user.ToResponse());
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<AuthUserResponse>> Login(
        [FromBody] LoginRequest request,
        CancellationToken ct)
    {
        var user = await authUseCase.LoginAsync(new LoginInput(request.Email, request.Password), ct);
        return Ok(user.ToResponse());
    }

    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        await authUseCase.LogoutAsync(ct);
        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<AuthUserResponse>> Me(CancellationToken ct)
    {
        var user = await authUseCase.GetCurrentUserAsync(ct);
        return Ok(user.ToResponse());
    }
}
