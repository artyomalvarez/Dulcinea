namespace Dulcinea.Application.Ports.Out;

/// <summary>
/// Resuelve el BusinessId autorizado del usuario actual en el servidor (claims/cookie),
/// nunca provisto por el cliente.
/// </summary>
public interface ICurrentBusiness
{
    Guid BusinessId { get; }
}
