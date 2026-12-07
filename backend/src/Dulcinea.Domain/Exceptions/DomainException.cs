namespace Dulcinea.Domain.Exceptions;

/// <summary>
/// Excepción base para reglas e invariantes de negocio violadas dentro del núcleo del dominio.
/// Lleva un código estable que la capa Api mapea a ProblemDetails (RFC 7807).
/// </summary>
public class DomainException : Exception
{
    public string Code { get; }

    public DomainException(string code, string message) : base(message)
    {
        Code = code;
    }
}

public sealed class InsufficientStockException(string itemId, decimal required, decimal available)
    : DomainException(
        "INSUFFICIENT_STOCK",
        $"Stock insuficiente para {itemId}: se requieren {required} y hay {available}.")
{
    public string ItemId { get; } = itemId;
    public decimal Required { get; } = required;
    public decimal Available { get; } = available;
}

public sealed class InvalidUnitConversionException(string fromUnit, string toUnit)
    : DomainException(
        "INVALID_UNIT_CONVERSION",
        $"Conversión de unidad incompatible: {fromUnit} → {toUnit}.")
{
    public string FromUnit { get; } = fromUnit;
    public string ToUnit { get; } = toUnit;
}

public sealed class NotFoundException(string entity, string id)
    : DomainException("NOT_FOUND", $"{entity} no encontrado: {id}.")
{
    public string Entity { get; } = entity;
    public string Id { get; } = id;
}

public sealed class DuplicateException(string entity, string key)
    : DomainException("DUPLICATE", $"{entity} duplicado: {key}.")
{
    public string Entity { get; } = entity;
    public string Key { get; } = key;
}

public sealed class InvalidInputException(string field, string reason)
    : DomainException("INVALID_INPUT", $"Entrada inválida en \"{field}\": {reason}")
{
    public string Field { get; } = field;
    public string Reason { get; } = reason;
}

public sealed class BusinessRuleException(string code, string message)
    : DomainException(code, message);

public sealed class ConcurrencyException(string entity, string id)
    : DomainException("CONCURRENCY", $"Conflicto de concurrencia en {entity}: {id}.")
{
    public string Entity { get; } = entity;
    public string Id { get; } = id;
}
