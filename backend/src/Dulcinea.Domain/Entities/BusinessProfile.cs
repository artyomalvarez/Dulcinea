using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Entities;

public sealed class BusinessProfile
{
    public Guid Id { get; private set; }
    public string BusinessName { get; private set; } = string.Empty;
    public string Tagline { get; private set; } = string.Empty;
    public string TaxId { get; private set; } = string.Empty;
    public string OwnerName { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public string Whatsapp { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string Address { get; private set; } = string.Empty;
    public string City { get; private set; } = string.Empty;
    public string CurrencySymbol { get; private set; } = "$";
    public string CurrencyCode { get; private set; } = "COP";
    public decimal DefaultTaxRate { get; private set; }
    public string TaxName { get; private set; } = "IVA";
    public string InvoicePrefix { get; private set; } = "FACT";
    public int NextInvoiceNumber { get; private set; } = 1;
    public string InvoiceFooterMessage { get; private set; } = string.Empty;

    private BusinessProfile() { } // EF Core

    public BusinessProfile(
        Guid id,
        string businessName,
        string tagline,
        string taxId,
        string ownerName,
        string phone,
        string whatsapp,
        string email,
        string address,
        string city,
        string currencySymbol = "$",
        string currencyCode = "COP",
        decimal defaultTaxRate = 19m,
        string taxName = "IVA",
        string invoicePrefix = "FACT",
        int nextInvoiceNumber = 1,
        string invoiceFooterMessage = "Gracias por su compra.")
    {
        if (id == Guid.Empty) throw new InvalidInputException(nameof(id), "El Id de negocio es obligatorio.");
        if (string.IsNullOrWhiteSpace(businessName))
            throw new InvalidInputException(nameof(businessName), "El nombre del negocio es obligatorio.");

        Id = id;
        BusinessName = businessName.Trim();
        Tagline = tagline.Trim();
        TaxId = taxId.Trim();
        OwnerName = ownerName.Trim();
        Phone = phone.Trim();
        Whatsapp = whatsapp.Trim();
        Email = email.Trim();
        Address = address.Trim();
        City = city.Trim();
        CurrencySymbol = string.IsNullOrWhiteSpace(currencySymbol) ? "$" : currencySymbol.Trim();
        CurrencyCode = string.IsNullOrWhiteSpace(currencyCode) ? "COP" : currencyCode.Trim().ToUpperInvariant();
        DefaultTaxRate = defaultTaxRate < 0m ? 0m : defaultTaxRate;
        TaxName = string.IsNullOrWhiteSpace(taxName) ? "IVA" : taxName.Trim();
        InvoicePrefix = string.IsNullOrWhiteSpace(invoicePrefix) ? "FACT" : invoicePrefix.Trim().ToUpperInvariant();
        NextInvoiceNumber = nextInvoiceNumber < 1 ? 1 : nextInvoiceNumber;
        InvoiceFooterMessage = invoiceFooterMessage.Trim();
    }

    public void UpdateProfile(
        string businessName,
        string tagline,
        string taxId,
        string ownerName,
        string phone,
        string whatsapp,
        string email,
        string address,
        string city,
        string currencySymbol,
        string currencyCode,
        decimal defaultTaxRate,
        string taxName,
        string invoicePrefix,
        string invoiceFooterMessage)
    {
        if (string.IsNullOrWhiteSpace(businessName))
            throw new InvalidInputException(nameof(businessName), "El nombre del negocio es obligatorio.");

        BusinessName = businessName.Trim();
        Tagline = tagline.Trim();
        TaxId = taxId.Trim();
        OwnerName = ownerName.Trim();
        Phone = phone.Trim();
        Whatsapp = whatsapp.Trim();
        Email = email.Trim();
        Address = address.Trim();
        City = city.Trim();
        CurrencySymbol = string.IsNullOrWhiteSpace(currencySymbol) ? "$" : currencySymbol.Trim();
        CurrencyCode = string.IsNullOrWhiteSpace(currencyCode) ? "COP" : currencyCode.Trim().ToUpperInvariant();
        DefaultTaxRate = defaultTaxRate < 0m ? 0m : defaultTaxRate;
        TaxName = string.IsNullOrWhiteSpace(taxName) ? "IVA" : taxName.Trim();
        InvoicePrefix = string.IsNullOrWhiteSpace(invoicePrefix) ? "FACT" : invoicePrefix.Trim().ToUpperInvariant();
        InvoiceFooterMessage = invoiceFooterMessage.Trim();
    }

    /// <summary>
    /// Reserva y avanza de forma monotónica el siguiente número de factura para evitar duplicados o reutilización.
    /// </summary>
    public string AllocateNextInvoiceNumber(int year)
    {
        var number = NextInvoiceNumber;
        NextInvoiceNumber++;
        return $"{InvoicePrefix}-{year}-{number:D3}";
    }
}
