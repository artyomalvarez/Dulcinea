using Dulcinea.Domain.Exceptions;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Domain.Tests;

public sealed class MoneyTests
{
    [Fact]
    public void Cop_Rounds_To_Zero_Decimals()
    {
        var money = Money.Of(1250.6m, "cop");

        Assert.Equal("COP", money.Currency);
        Assert.Equal(1251m, money.Amount);
        Assert.Equal("1251 COP", money.ToString());
    }

    [Fact]
    public void Usd_Rounds_To_Two_Decimals()
    {
        var money = Money.Of(10.456m, "usd");

        Assert.Equal("USD", money.Currency);
        Assert.Equal(10.46m, money.Amount);
        Assert.Equal("10.46 USD", money.ToString());
    }

    [Fact]
    public void Adding_Different_Currencies_Throws_BusinessRuleException()
    {
        var cop = Money.Of(5000m, "COP");
        var usd = Money.Of(5m, "USD");

        var ex = Assert.Throws<BusinessRuleException>(() => cop.Add(usd));
        Assert.Equal("CURRENCY_MISMATCH", ex.Code);
    }
}
