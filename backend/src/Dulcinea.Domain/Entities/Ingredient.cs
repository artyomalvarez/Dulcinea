using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Exceptions;

namespace Dulcinea.Domain.Entities;

public sealed class Ingredient
{
    public Guid Id { get; private set; }
    public Guid BusinessId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Category { get; private set; } = "Otros";
    public decimal PurchasePackageQuantity { get; private set; }
    public UnitOfMeasure PurchasePackageUnit { get; private set; }
    public decimal PurchaseCost { get; private set; }
    public decimal CurrentStock { get; private set; }
    public decimal MinStockAlert { get; private set; }
    public string? Notes { get; private set; }

    private Ingredient() { } // EF Core

    public Ingredient(
        Guid id,
        Guid businessId,
        string name,
        string category,
        decimal purchasePackageQuantity,
        UnitOfMeasure purchasePackageUnit,
        decimal purchaseCost,
        decimal currentStock = 0m,
        decimal minStockAlert = 0m,
        string? notes = null)
    {
        if (id == Guid.Empty) throw new InvalidInputException(nameof(id), "Id obligatorio.");
        if (businessId == Guid.Empty) throw new InvalidInputException(nameof(businessId), "BusinessId obligatorio.");
        if (string.IsNullOrWhiteSpace(name)) throw new InvalidInputException(nameof(name), "El nombre del insumo es obligatorio.");
        if (purchasePackageQuantity <= 0m) throw new InvalidInputException(nameof(purchasePackageQuantity), "La cantidad del paquete debe ser mayor a 0.");
        if (purchaseCost <= 0m) throw new InvalidInputException(nameof(purchaseCost), "El costo debe ser mayor a 0.");
        if (currentStock < 0m) throw new InvalidInputException(nameof(currentStock), "El stock no puede ser negativo.");
        if (minStockAlert < 0m) throw new InvalidInputException(nameof(minStockAlert), "El stock mínimo no puede ser negativo.");

        Id = id;
        BusinessId = businessId;
        Name = name.Trim();
        Category = NormalizeCategory(category);
        PurchasePackageQuantity = Math.Round(purchasePackageQuantity, 4, MidpointRounding.AwayFromZero);
        PurchasePackageUnit = purchasePackageUnit;
        PurchaseCost = Math.Round(purchaseCost, 2, MidpointRounding.AwayFromZero);
        CurrentStock = Math.Round(currentStock, 4, MidpointRounding.AwayFromZero);
        MinStockAlert = Math.Round(minStockAlert, 4, MidpointRounding.AwayFromZero);
        Notes = notes?.Trim();
    }

    public static string NormalizeCategory(string? raw) => raw?.Trim() switch
    {
        "Harinas y Granos" => "Harinas y Polvos",
        "Azúcares" => "Azúcares y Endulzantes",
        "Esencias y Frutas" => "Esencias, Frutas y Sabores",
        null or "" => "Otros",
        var valid => valid
    };

    public void UpdateDetails(
        string name,
        string category,
        decimal purchasePackageQuantity,
        UnitOfMeasure purchasePackageUnit,
        decimal purchaseCost,
        decimal minStockAlert,
        string? notes)
    {
        if (string.IsNullOrWhiteSpace(name)) throw new InvalidInputException(nameof(name), "El nombre del insumo es obligatorio.");
        if (purchasePackageQuantity <= 0m) throw new InvalidInputException(nameof(purchasePackageQuantity), "La cantidad del paquete debe ser mayor a 0.");
        if (purchaseCost <= 0m) throw new InvalidInputException(nameof(purchaseCost), "El costo debe ser mayor a 0.");
        if (minStockAlert < 0m) throw new InvalidInputException(nameof(minStockAlert), "El stock mínimo no puede ser negativo.");

        Name = name.Trim();
        Category = NormalizeCategory(category);
        PurchasePackageQuantity = Math.Round(purchasePackageQuantity, 4, MidpointRounding.AwayFromZero);
        PurchasePackageUnit = purchasePackageUnit;
        PurchaseCost = Math.Round(purchaseCost, 2, MidpointRounding.AwayFromZero);
        MinStockAlert = Math.Round(minStockAlert, 4, MidpointRounding.AwayFromZero);
        Notes = notes?.Trim();
    }

    public void DeductStock(decimal quantity)
    {
        if (quantity <= 0m) throw new InvalidInputException(nameof(quantity), "La cantidad a descontar debe ser positiva.");
        if (CurrentStock < quantity)
            throw new InsufficientStockException(Name, quantity, CurrentStock);

        CurrentStock = Math.Round(CurrentStock - quantity, 4, MidpointRounding.AwayFromZero);
    }

    public void AddStock(decimal quantity)
    {
        if (quantity <= 0m) throw new InvalidInputException(nameof(quantity), "La cantidad a sumar debe ser positiva.");
        CurrentStock = Math.Round(CurrentStock + quantity, 4, MidpointRounding.AwayFromZero);
    }

    public void SetAbsoluteStock(decimal newStock)
    {
        if (newStock < 0m) throw new InvalidInputException(nameof(newStock), "El stock no puede ser negativo.");
        CurrentStock = Math.Round(newStock, 4, MidpointRounding.AwayFromZero);
    }
}
