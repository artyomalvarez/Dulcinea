using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Exceptions;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;

namespace Dulcinea.Infrastructure.Identity;

public sealed record RegistrationPolicy(bool AllowOpenRegistration);

public sealed class IdentityAuthService(
    UserManager<ApplicationUser> userManager,
    SignInManager<ApplicationUser> signInManager,
    IBusinessRepository businessRepository,
    IUnitOfWork unitOfWork,
    ICurrentBusiness currentBusiness,
    Microsoft.AspNetCore.Http.IHttpContextAccessor httpContextAccessor,
    IConfiguration configuration,
    RegistrationPolicy registrationPolicy) : IAuthUseCase
{
    public async Task<AuthenticatedUser> RegisterAsync(RegisterAccountInput input, CancellationToken ct = default)
    {
        EnsureRegistrationAllowed(input.InviteCode);

        if (string.IsNullOrWhiteSpace(input.Email))
            throw new InvalidInputException(nameof(input.Email), "El correo electrónico es obligatorio.");
        if (string.IsNullOrWhiteSpace(input.Password))
            throw new InvalidInputException(nameof(input.Password), "La contraseña es obligatoria.");
        if (string.IsNullOrWhiteSpace(input.BusinessName))
            throw new InvalidInputException(nameof(input.BusinessName), "El nombre del negocio es obligatorio.");

        var normalizedEmail = input.Email.Trim();
        var existing = await userManager.FindByEmailAsync(normalizedEmail);
        if (existing is not null)
            throw new DuplicateException("Usuario", normalizedEmail);

        var userId = Guid.NewGuid();
        var businessId = Guid.NewGuid();
        var displayName = string.IsNullOrWhiteSpace(input.DisplayName) ? normalizedEmail : input.DisplayName.Trim();

        var user = new ApplicationUser
        {
            Id = userId,
            UserName = normalizedEmail,
            Email = normalizedEmail,
            BusinessId = businessId,
            DisplayName = displayName
        };

        await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var createResult = await userManager.CreateAsync(user, input.Password);
            if (!createResult.Succeeded)
            {
                var detail = string.Join(" ", createResult.Errors.Select(e => e.Description));
                throw new InvalidInputException(nameof(input.Password), detail);
            }

            await userManager.AddClaimAsync(user, new Claim(HttpCurrentBusiness.BusinessIdClaimType, businessId.ToString("D")));

            var profile = new BusinessProfile(
                businessId,
                input.BusinessName,
                tagline: string.Empty,
                taxId: string.Empty,
                ownerName: displayName,
                phone: string.Empty,
                whatsapp: string.Empty,
                email: normalizedEmail,
                address: string.Empty,
                city: string.Empty);

            await businessRepository.AddAsync(profile, token);
            await unitOfWork.SaveChangesAsync(token);
        }, ct);

        await signInManager.SignInWithClaimsAsync(
            user,
            isPersistent: true,
            [new Claim(HttpCurrentBusiness.BusinessIdClaimType, businessId.ToString("D"))]);

        return new AuthenticatedUser(user.Id, user.BusinessId, user.Email!, user.DisplayName);
    }

    public async Task<AuthenticatedUser> LoginAsync(LoginInput input, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(input.Email) || string.IsNullOrWhiteSpace(input.Password))
            throw new InvalidInputException(nameof(input.Email), "Correo y contraseña obligatorios.");

        var user = await userManager.FindByEmailAsync(input.Email.Trim())
            ?? throw new BusinessRuleException("INVALID_CREDENTIALS", "Credenciales inválidas.");

        var check = await signInManager.CheckPasswordSignInAsync(user, input.Password, lockoutOnFailure: true);
        if (check.IsLockedOut)
            throw new BusinessRuleException("ACCOUNT_LOCKED", "Cuenta bloqueada temporalmente por intentos fallidos.");
        if (!check.Succeeded)
            throw new BusinessRuleException("INVALID_CREDENTIALS", "Credenciales inválidas.");

        await signInManager.SignInWithClaimsAsync(
            user,
            isPersistent: true,
            [new Claim(HttpCurrentBusiness.BusinessIdClaimType, user.BusinessId.ToString("D"))]);

        return new AuthenticatedUser(user.Id, user.BusinessId, user.Email ?? string.Empty, user.DisplayName);
    }

    public Task LogoutAsync(CancellationToken ct = default) =>
        signInManager.SignOutAsync();

    public async Task<AuthenticatedUser> GetCurrentUserAsync(CancellationToken ct = default)
    {
        var userIdRaw = httpContextAccessor.HttpContext?.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(userIdRaw, out var userId))
            throw new BusinessRuleException("UNAUTHENTICATED", "Sesión no autenticada.");

        var user = await userManager.FindByIdAsync(userId.ToString())
            ?? throw new BusinessRuleException("UNAUTHENTICATED", "Usuario no encontrado.");

        return new AuthenticatedUser(user.Id, currentBusiness.BusinessId, user.Email ?? string.Empty, user.DisplayName);
    }

    private void EnsureRegistrationAllowed(string? inviteCode)
    {
        if (registrationPolicy.AllowOpenRegistration)
            return;

        var expectedCode = configuration["Auth:RegistrationInviteCode"];
        if (string.IsNullOrWhiteSpace(expectedCode))
        {
            throw new BusinessRuleException(
                "REGISTRATION_DISABLED",
                "El registro público está deshabilitado en este entorno.");
        }

        if (string.IsNullOrWhiteSpace(inviteCode))
        {
            throw new BusinessRuleException(
                "INVALID_INVITE_CODE",
                "Se requiere un código de invitación válido para registrar una cuenta.");
        }

        var expectedHash = SHA256.HashData(Encoding.UTF8.GetBytes(expectedCode.Trim()));
        var providedHash = SHA256.HashData(Encoding.UTF8.GetBytes(inviteCode.Trim()));

        if (!CryptographicOperations.FixedTimeEquals(expectedHash, providedHash))
        {
            throw new BusinessRuleException(
                "INVALID_INVITE_CODE",
                "Código de invitación inválido.");
        }
    }
}
