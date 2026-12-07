using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.ValueObjects;

/// <summary>
/// Cantidad positiva o cero con su unidad de medida (precisión decimal 18,4 en BD).
/// </summary>
public readonly record struct Quantity
{
    public decimal Amount { get; }
    public UnitOfMeasure Unit { get; }

    private Quantity(decimal amount, UnitOfMeasure unit)
    {
        if (amount < 0m)
            throw new InvalidInputException(nameof(amount), $"La cantidad no puede ser negativa: {amount}.");

        Amount = Math.Round(amount, 4, MidpointRounding.AwayFromZero);
        Unit = unit;
    }

    public static Quantity Of(decimal amount, UnitOfMeasure unit) => new(amount, unit);

    /// <summary>
    /// Convierte a otra unidad compatible. Devuelve 0 si las dimensiones son incompatibles.
    /// </summary>
    public decimal To(UnitOfMeasure targetUnit)
    {
        if (Amount <= 0m) return 0m;
        if (Unit == targetUnit) return Amount;

        var fromBase = UnitOfMeasureExtensions.ConvertToBaseUnit(Amount, Unit);
        var toBase = UnitOfMeasureExtensions.ConvertToBaseUnit(1m, targetUnit);

        if (toBase.BaseValue <= 0m) return 0m;

        if (fromBase.Dimension == toBase.Dimension)
            return Math.Round(fromBase.BaseValue / toBase.BaseValue, 4, MidpointRounding.AwayFromZero);

        // Cucharadas y cucharaditas culinarias también pueden convertir a volumen (ml / l)
        if (Unit is UnitOfMeasure.Cda or UnitOfMeasure.Cdta && toBase.Dimension == UnitDimension.Volume)
        {
            var mlQty = Amount * (Unit == UnitOfMeasure.Cda ? 15m : 5m);
            return Math.Round(mlQty / toBase.BaseValue, 4, MidpointRounding.AwayFromZero);
        }

        return 0m;
    }

    /// <summary>
    /// Convierte a otra unidad compatible o lanza InvalidUnitConversionException si son incompatibles.
    /// </summary>
    public Quantity ConvertToStrict(UnitOfMeasure targetUnit)
    {
        if (Unit == targetUnit || Amount == 0m)
            return new Quantity(Amount, targetUnit);

        var converted = To(targetUnit);
        if (converted <= 0m)
            throw new InvalidUnitConversionException(Unit.ToCode(), targetUnit.ToCode());

        return new Quantity(converted, targetUnit);
    }
}
