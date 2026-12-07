using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.ValueObjects;

public readonly record struct UnitConversion(decimal BaseValue, UnitDimension Dimension);

public static class UnitOfMeasureExtensions
{
    /// <summary>
    /// Convierte a la unidad base estándar:
    /// Masa → gramos ('g') | Volumen → mililitros ('ml') | Conteo → piezas ('pza')
    /// </summary>
    public static UnitConversion ConvertToBaseUnit(decimal quantity, UnitOfMeasure unit) => unit switch
    {
        UnitOfMeasure.Kg => new UnitConversion(quantity * 1000m, UnitDimension.Mass),
        UnitOfMeasure.G => new UnitConversion(quantity, UnitDimension.Mass),
        UnitOfMeasure.L => new UnitConversion(quantity * 1000m, UnitDimension.Volume),
        UnitOfMeasure.Ml => new UnitConversion(quantity, UnitDimension.Volume),
        UnitOfMeasure.Docena => new UnitConversion(quantity * 12m, UnitDimension.Count),
        UnitOfMeasure.Pza => new UnitConversion(quantity, UnitDimension.Count),
        UnitOfMeasure.Cda => new UnitConversion(quantity * 15m, UnitDimension.Mass),
        UnitOfMeasure.Cdta => new UnitConversion(quantity * 5m, UnitDimension.Mass),
        _ => new UnitConversion(quantity, UnitDimension.Count)
    };

    public static string ToCode(this UnitOfMeasure unit) => unit switch
    {
        UnitOfMeasure.G => "g",
        UnitOfMeasure.Kg => "kg",
        UnitOfMeasure.Ml => "ml",
        UnitOfMeasure.L => "l",
        UnitOfMeasure.Pza => "pza",
        UnitOfMeasure.Cda => "cda",
        UnitOfMeasure.Cdta => "cdta",
        UnitOfMeasure.Docena => "docena",
        _ => throw new InvalidInputException(nameof(unit), $"Unidad desconocida: {unit}")
    };

    public static UnitOfMeasure Parse(string code)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new InvalidInputException(nameof(code), "La unidad de medida es obligatoria.");

        return code.Trim().ToLowerInvariant() switch
        {
            "g" => UnitOfMeasure.G,
            "kg" => UnitOfMeasure.Kg,
            "ml" => UnitOfMeasure.Ml,
            "l" => UnitOfMeasure.L,
            "pza" => UnitOfMeasure.Pza,
            "cda" => UnitOfMeasure.Cda,
            "cdta" => UnitOfMeasure.Cdta,
            "docena" => UnitOfMeasure.Docena,
            _ => throw new InvalidInputException(nameof(code), $"Unidad no soportada: {code}")
        };
    }
}
