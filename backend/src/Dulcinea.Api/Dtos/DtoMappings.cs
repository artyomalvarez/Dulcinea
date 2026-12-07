using Dulcinea.Application.Ports.In;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Api.Dtos;

internal static class DtoMappings
{
    public static AuthUserResponse ToResponse(this AuthenticatedUser user) =>
        new(user.UserId, user.BusinessId, user.Email, user.DisplayName);

    public static BusinessProfileResponse ToResponse(this BusinessProfile p) =>
        new(p.Id, p.BusinessName, p.Tagline, p.TaxId, p.OwnerName, p.Phone, p.Whatsapp, p.Email,
            p.Address, p.City, p.CurrencySymbol, p.CurrencyCode, p.DefaultTaxRate, p.TaxName,
            p.InvoicePrefix, p.NextInvoiceNumber, p.InvoiceFooterMessage);

    public static IngredientResponse ToResponse(this Ingredient i) =>
        new(i.Id, i.Name, i.Category, i.PurchasePackageQuantity, i.PurchasePackageUnit.ToCode(),
            i.PurchaseCost, i.CurrentStock, i.MinStockAlert, i.Notes);

    public static InventoryMovementResponse ToResponse(this InventoryMovement m) =>
        new(m.Id, m.Type, m.Date, m.CreatedAtUtc, m.IngredientId, m.BatchId, m.SaleId, m.WasteId,
            m.Quantity, m.Unit, m.UnitCost, m.ReferenceMovementId, m.Notes);

    public static ProductResponse ToResponse(this Product p) =>
        new(
            p.Id,
            p.Name,
            p.Category,
            p.Description,
            p.Ingredients.Select(r => new RecipeIngredientResponse(
                r.IngredientId,
                r.Name,
                r.Quantity,
                r.RecipeUnit.ToCode(),
                r.CalculatedCost)).ToList(),
            p.OtherDirectCosts,
            p.BatchYieldUnits,
            p.YieldUnitName,
            p.SuggestedMarginPercent,
            p.SellingPrice,
            p.Notes,
            p.ImageUrl);

    public static ProductionBatchResponse ToResponse(this ProductionBatch b) =>
        new(
            b.Id,
            b.BatchCode,
            b.Date,
            b.ProductId,
            b.ProductName,
            b.NumberOfBatches,
            b.UnitsPerBatch,
            b.TotalUnitsProduced,
            b.TotalSuppliesCost,
            b.CostPerUnit,
            b.UnitsSold,
            b.AvailableUnits,
            b.Notes,
            b.Status,
            b.RecipeSnapshot.Select(s => new RecipeSnapshotResponse(
                s.IngredientId,
                s.Name,
                s.Quantity,
                s.RecipeUnit.ToCode(),
                s.DeductedInPurchaseUnit,
                s.PurchaseUnit.ToCode(),
                s.Cost)).ToList());

    public static SaleResponse ToResponse(this Sale s) =>
        new(
            s.Id,
            s.SaleNumber,
            s.Date,
            s.CustomerName,
            s.CustomerPhone,
            s.CustomerEmail,
            s.Items.Select(l => new SaleLineResponse(
                l.ProductId,
                l.ProductName,
                l.Quantity,
                l.UnitCost,
                l.UnitPrice,
                l.TotalPrice,
                l.UnitProfit)).ToList(),
            s.Subtotal,
            s.TaxRatePercent,
            s.TaxAmount,
            s.TotalAmount,
            s.TotalCost,
            s.NetProfit,
            s.PaymentMethod,
            s.PaymentStatus,
            s.Notes,
            s.InvoiceId,
            s.Allocations.Select(a => new SaleAllocationResponse(a.BatchId, a.Units, a.UnitPrice)).ToList());

    public static InvoiceResponse ToResponse(this Invoice i) =>
        new(
            i.Id,
            i.InvoiceNumber,
            i.IssueDate,
            i.DueDate,
            i.BusinessName,
            i.BusinessTaxId,
            i.BusinessAddress,
            i.BusinessPhone,
            i.BusinessEmail,
            i.CustomerName,
            i.CustomerTaxId,
            i.CustomerAddress,
            i.CustomerPhone,
            i.CustomerEmail,
            i.Items.Select(it => new InvoiceItemResponse(it.Id, it.Description, it.Quantity, it.UnitPrice, it.Amount)).ToList(),
            i.Subtotal,
            i.TaxRatePercent,
            i.TaxAmount,
            i.Total,
            i.PaymentMethod,
            i.Status,
            i.Notes,
            i.SaleId,
            i.ElectronicCufe,
            i.ElectronicStatus);

    public static WasteResponse ToResponse(this WasteRecord w) =>
        new(w.Id, w.Date, w.Type, w.ItemId, w.ItemName, w.Quantity, w.Unit, w.DirectCostLost,
            w.PotentialRevenueLost, w.Reason, w.Notes);
}
