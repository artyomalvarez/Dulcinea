using System.Globalization;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.ValueObjects;

/// <summary>
/// Value Object para dinero en decimal(18,2) con moneda explícita.
/// COP usa 0 decimales por defecto; cualquier otra moneda usa 2 decimales.
/// </summary>
public readonly record struct Money
{
    public decimal Amount { get; }
    public string Currency { get; }

    private Money(decimal amount, string currency)
    {
        Currency = NormalizeCurrency(currency);
        Amount = Round(amount, Currency);
    }

    public static Money Of(decimal amount, string currency = "COP") => new(amount, currency);

    public static Money Zero(string currency = "COP") => new(0m, currency);

    public static int CurrencyDecimals(string currency) =>
        string.Equals(NormalizeCurrency(currency), "COP", StringComparison.Ordinal) ? 0 : 2;

    public static decimal Round(decimal amount, string currency = "COP") =>
        Math.Round(amount, CurrencyDecimals(currency), MidpointRounding.AwayFromZero);

    public Money Add(Money other)
    {
        EnsureSameCurrency(other);
        return new Money(Amount + other.Amount, Currency);
    }

    public Money Subtract(Money other)
    {
        EnsureSameCurrency(other);
        return new Money(Amount - other.Amount, Currency);
    }

    public Money Multiply(decimal factor) => new(Amount * factor, Currency);

    public static Money operator +(Money left, Money right) => left.Add(right);

    public static Money operator -(Money left, Money right) => left.Subtract(right);

    public static Money operator *(Money money, decimal factor) => money.Multiply(factor);

    public override string ToString()
    {
        var decimals = CurrencyDecimals(Currency);
        return $"{Amount.ToString($"F{decimals}", CultureInfo.InvariantCulture)} {Currency}";
    }

    private void EnsureSameCurrency(Money other)
    {
        if (!string.Equals(Currency, other.Currency, StringComparison.Ordinal))
        {
            throw new BusinessRuleException(
                "CURRENCY_MISMATCH",
                $"No se pueden operar monedas distintas: {Currency} y {other.Currency}.");
        }
    }

    private static string NormalizeCurrency(string currency)
    {
        if (string.IsNullOrWhiteSpace(currency))
            throw new InvalidInputException(nameof(currency), "La moneda es obligatoria.");

        return currency.Trim().ToUpperInvariant();
    }
}
