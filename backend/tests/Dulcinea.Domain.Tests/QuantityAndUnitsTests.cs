using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Domain.Tests;

public sealed class QuantityAndUnitsTests
{
    [Theory]
    [InlineData(500, UnitOfMeasure.G, UnitOfMeasure.Kg, 0.5)]
    [InlineData(250, UnitOfMeasure.Ml, UnitOfMeasure.L, 0.25)]
    [InlineData(6, UnitOfMeasure.Pza, UnitOfMeasure.Docena, 0.5)]
    [InlineData(2, UnitOfMeasure.Cda, UnitOfMeasure.Ml, 30)]
    [InlineData(100, UnitOfMeasure.G, UnitOfMeasure.Pza, 0)]
    public void Converts_Compatible_Units_And_Returns_Zero_For_Incompatible(
        decimal amount,
        UnitOfMeasure from,
        UnitOfMeasure to,
        decimal expected)
    {
        var q = Quantity.Of(amount, from);
        Assert.Equal(expected, q.To(to));
    }

    [Fact]
    public void ConvertToStrict_Throws_When_Dimensions_Are_Incompatible()
    {
        var q = Quantity.Of(100m, UnitOfMeasure.G);
        var ex = Assert.Throws<InvalidUnitConversionException>(() => q.ConvertToStrict(UnitOfMeasure.Pza));
        Assert.Equal("INVALID_UNIT_CONVERSION", ex.Code);
    }

    [Fact]
    public void Parse_And_ToCode_RoundTrip()
    {
        Assert.Equal(UnitOfMeasure.Docena, UnitOfMeasureExtensions.Parse("DOCENA"));
        Assert.Equal("docena", UnitOfMeasure.Docena.ToCode());
    }
}
