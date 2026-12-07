namespace Dulcinea.Domain.Enums;

public enum PaymentMethod
{
    Efectivo,
    Transferencia,
    Tarjeta,
    LinkDePago,
    Otro
}

public enum PaymentStatus
{
    Pagado,
    Anticipo,
    Pendiente
}
