using System.Globalization;
using System.Text.Json;
using Dulcinea.Application.Ports.In;
using Dulcinea.Application.Ports.Out;
using Dulcinea.Domain.Entities;
using Dulcinea.Domain.Enums;
using Dulcinea.Domain.Services;
using Dulcinea.Domain.ValueObjects;

namespace Dulcinea.Application.Services;

/// <summary>
/// Importa respaldos JSON del frontend (dulcinea_app_store_v1 y dulcecosto_*)
/// validando invariantes, remapeando IDs legacy a Guid de servidor y sin cargar datos demo.
/// </summary>
public sealed class BackupImportService(
    ICurrentBusiness currentBusiness,
    IBusinessRepository businessRepository,
    IIngredientRepository ingredientRepository,
    IProductRepository productRepository,
    IProductionBatchRepository batchRepository,
    ISaleRepository saleRepository,
    IInvoiceRepository invoiceRepository,
    IWasteRepository wasteRepository,
    IInventoryLedger ledger,
    IUnitOfWork unitOfWork,
    IClock clock) : IBackupImportUseCase
{
    public async Task<string> ExportAsync(CancellationToken ct = default)
    {
        var businessId = currentBusiness.BusinessId;
        var profile = await businessRepository.GetAsync(businessId, ct);
        var ingredients = await ingredientRepository.GetAllAsync(ct);
        var products = await productRepository.GetAllAsync(ct);
        var batches = await batchRepository.GetAllAsync(ct);
        var sales = await saleRepository.GetAllAsync(ct);
        var invoices = await invoiceRepository.GetAllAsync(ct);
        var wastes = await wasteRepository.GetAllAsync(ct);

        var payload = new
        {
            version = "1.0",
            exportedAt = clock.UtcNow.ToString("O", CultureInfo.InvariantCulture),
            business = profile,
            ingredients = ingredients.Select(i => new
            {
                i.Id,
                i.Name,
                i.Category,
                i.PurchasePackageQuantity,
                purchasePackageUnit = i.PurchasePackageUnit.ToCode(),
                i.PurchaseCost,
                i.CurrentStock,
                i.MinStockAlert,
                i.Notes
            }),
            products = products.Select(p => new
            {
                p.Id,
                p.Name,
                p.Category,
                p.Description,
                ingredients = p.Ingredients.Select(r => new
                {
                    r.IngredientId,
                    r.Name,
                    r.Quantity,
                    recipeUnit = r.RecipeUnit.ToCode(),
                    r.CalculatedCost
                }),
                p.OtherDirectCosts,
                p.BatchYieldUnits,
                p.YieldUnitName,
                p.SuggestedMarginPercent,
                p.SellingPrice,
                p.Notes,
                p.ImageUrl
            }),
            batches,
            sales,
            invoices,
            wastes
        };

        return JsonSerializer.Serialize(payload, new JsonSerializerOptions(JsonSerializerDefaults.Web)
        {
            WriteIndented = true
        });
    }

    public async Task<BackupImportSummary> ImportAsync(ImportBackupCommand command, CancellationToken ct = default)
    {
        var errors = new List<string>();
        var warnings = new List<string>();

        if (string.IsNullOrWhiteSpace(command.RawJson))
        {
            errors.Add("El respaldo JSON está vacío.");
            return EmptyFailure(command.DryRun, errors, warnings);
        }

        JsonDocument doc;
        try
        {
            doc = JsonDocument.Parse(command.RawJson);
        }
        catch (JsonException ex)
        {
            errors.Add($"JSON inválido: {ex.Message}");
            return EmptyFailure(command.DryRun, errors, warnings);
        }

        using (doc)
        {
            if (doc.RootElement.ValueKind != JsonValueKind.Object)
            {
                errors.Add("El respaldo debe ser un objeto JSON.");
                return EmptyFailure(command.DryRun, errors, warnings);
            }

            var root = UnwrapStoreState(doc.RootElement);
            var businessId = currentBusiness.BusinessId;
            var idMap = new Dictionary<string, Guid>(StringComparer.Ordinal);

            BusinessProfile? parsedBusiness = null;
            var businessEl = FindSection(root, "business", "dulcecosto_business_v1");
            if (businessEl.HasValue && businessEl.Value.ValueKind == JsonValueKind.Object)
            {
                parsedBusiness = ParseBusiness(businessEl.Value, businessId, errors);
            }

            var parsedIngredients = ParseArray(root, ["ingredients", "dulcecosto_ingredients_v3"], (el, idx) =>
                ParseIngredient(el, idx, businessId, idMap, errors));

            var parsedProducts = ParseArray(root, ["products", "dulcecosto_products_v1"], (el, idx) =>
                ParseProduct(el, idx, businessId, idMap, warnings, errors));

            var parsedBatches = ParseArray(root, ["batches", "dulcecosto_batches_v2"], (el, idx) =>
                ParseBatch(el, idx, businessId, idMap, errors));

            var parsedSales = ParseArray(root, ["sales", "dulcecosto_sales_v2"], (el, idx) =>
                ParseSale(el, idx, businessId, idMap, parsedBatches, parsedProducts, errors));

            var parsedInvoices = ParseArray(root, ["invoices", "dulcecosto_invoices_v1"], (el, idx) =>
                ParseInvoice(el, idx, businessId, idMap, parsedBusiness, errors));

            var parsedWastes = ParseArray(root, ["wastes", "dulcecosto_wastes_v1"], (el, idx) =>
                ParseWaste(el, idx, businessId, idMap, errors));

            if (parsedBusiness is null
                && parsedIngredients.Count == 0
                && parsedProducts.Count == 0
                && parsedBatches.Count == 0
                && parsedSales.Count == 0
                && parsedInvoices.Count == 0
                && parsedWastes.Count == 0)
            {
                errors.Add("El respaldo no contiene secciones reconocibles de Dulcinea.");
            }

            if (errors.Count > 0)
            {
                return new BackupImportSummary(
                    command.DryRun,
                    Success: false,
                    parsedBusiness is not null,
                    parsedIngredients.Count,
                    parsedProducts.Count,
                    parsedBatches.Count,
                    parsedSales.Count,
                    parsedInvoices.Count,
                    parsedWastes.Count,
                    errors,
                    warnings);
            }

            if (command.DryRun)
            {
                return new BackupImportSummary(
                    DryRun: true,
                    Success: true,
                    parsedBusiness is not null,
                    parsedIngredients.Count,
                    parsedProducts.Count,
                    parsedBatches.Count,
                    parsedSales.Count,
                    parsedInvoices.Count,
                    parsedWastes.Count,
                    errors,
                    warnings);
            }

            if (!command.AllowMerge)
            {
                var existingIngredients = await ingredientRepository.GetAllAsync(ct);
                var existingProducts = await productRepository.GetAllAsync(ct);
                var existingSales = await saleRepository.GetAllAsync(ct);
                if (existingIngredients.Count > 0 || existingProducts.Count > 0 || existingSales.Count > 0)
                {
                    errors.Add("BUSINESS_NOT_EMPTY: El negocio ya tiene registros existentes. Active AllowMerge para importar adicionalmente.");
                    return EmptyFailure(false, errors, warnings);
                }
            }

            await unitOfWork.ExecuteInTransactionAsync(async token =>
            {
                if (parsedBusiness is not null)
                {
                    var currentProfile = await businessRepository.GetAsync(businessId, token);
                    if (currentProfile is null)
                    {
                        await businessRepository.AddAsync(parsedBusiness, token);
                    }
                    else
                    {
                        currentProfile.UpdateProfile(
                            parsedBusiness.BusinessName,
                            parsedBusiness.Tagline,
                            parsedBusiness.TaxId,
                            parsedBusiness.OwnerName,
                            parsedBusiness.Phone,
                            parsedBusiness.Whatsapp,
                            parsedBusiness.Email,
                            parsedBusiness.Address,
                            parsedBusiness.City,
                            parsedBusiness.CurrencySymbol,
                            parsedBusiness.CurrencyCode,
                            parsedBusiness.DefaultTaxRate,
                            parsedBusiness.TaxName,
                            parsedBusiness.InvoicePrefix,
                            parsedBusiness.InvoiceFooterMessage);
                        while (currentProfile.NextInvoiceNumber < parsedBusiness.NextInvoiceNumber)
                        {
                            currentProfile.AllocateNextInvoiceNumber(clock.Today.Year);
                        }
                        await businessRepository.UpdateAsync(currentProfile, token);
                    }
                }

                foreach (var ing in parsedIngredients)
                {
                    await ingredientRepository.AddAsync(ing, token);
                    if (ing.CurrentStock > 0m)
                    {
                        await ledger.AppendAsync(new InventoryMovement(
                            Guid.NewGuid(),
                            businessId,
                            MovementType.Entry,
                            clock.Today,
                            clock.UtcNow,
                            ing.CurrentStock,
                            ing.PurchasePackageUnit.ToCode(),
                            ingredientId: ing.Id,
                            unitCost: ing.PurchaseCost,
                            notes: $"Importación respaldo: {ing.Name}"), token);
                    }
                }

                foreach (var product in parsedProducts)
                    await productRepository.AddAsync(product, token);

                foreach (var batch in parsedBatches)
                    await batchRepository.AddAsync(batch, token);

                foreach (var sale in parsedSales)
                    await saleRepository.AddAsync(sale, token);

                foreach (var invoice in parsedInvoices)
                    await invoiceRepository.AddAsync(invoice, token);

                foreach (var waste in parsedWastes)
                    await wasteRepository.AddAsync(waste, token);

                await unitOfWork.SaveChangesAsync(token);
            }, ct);

            return new BackupImportSummary(
                DryRun: false,
                Success: true,
                parsedBusiness is not null,
                parsedIngredients.Count,
                parsedProducts.Count,
                parsedBatches.Count,
                parsedSales.Count,
                parsedInvoices.Count,
                parsedWastes.Count,
                errors,
                warnings);
        }
    }

    private static BackupImportSummary EmptyFailure(bool dryRun, List<string> errors, List<string> warnings) =>
        new(dryRun, false, false, 0, 0, 0, 0, 0, 0, errors, warnings);

    private static JsonElement UnwrapStoreState(JsonElement root)
    {
        if (root.TryGetProperty("state", out var state) && state.ValueKind == JsonValueKind.Object)
            return state;
        return root;
    }

    private static JsonElement? FindSection(JsonElement root, params string[] keys)
    {
        foreach (var key in keys)
        {
            if (root.TryGetProperty(key, out var val) && val.ValueKind != JsonValueKind.Null && val.ValueKind != JsonValueKind.Undefined)
                return val;
        }
        return null;
    }

    private static List<T> ParseArray<T>(JsonElement root, string[] keys, Func<JsonElement, int, T?> parser) where T : class
    {
        var section = FindSection(root, keys);
        if (!section.HasValue || section.Value.ValueKind != JsonValueKind.Array)
            return [];

        var list = new List<T>();
        var idx = 0;
        foreach (var item in section.Value.EnumerateArray())
        {
            if (item.ValueKind == JsonValueKind.Object)
            {
                var parsed = parser(item, idx);
                if (parsed is not null) list.Add(parsed);
            }
            idx++;
        }
        return list;
    }

    private static Guid ResolveGuid(string? rawId, Dictionary<string, Guid> idMap)
    {
        if (string.IsNullOrWhiteSpace(rawId))
            return Guid.NewGuid();

        var key = rawId.Trim();
        if (idMap.TryGetValue(key, out var existing))
            return existing;

        var mapped = Guid.NewGuid();
        idMap[key] = mapped;
        return mapped;
    }

    private static BusinessProfile? ParseBusiness(JsonElement el, Guid businessId, List<string> errors)
    {
        var name = GetString(el, "businessName");
        if (string.IsNullOrWhiteSpace(name))
        {
            errors.Add("business.businessName es obligatorio.");
            return null;
        }

        return new BusinessProfile(
            businessId,
            name,
            GetString(el, "tagline") ?? "",
            GetString(el, "taxId") ?? "",
            GetString(el, "ownerName") ?? "",
            GetString(el, "phone") ?? "",
            GetString(el, "whatsapp") ?? "",
            GetString(el, "email") ?? "",
            GetString(el, "address") ?? "",
            GetString(el, "city") ?? "",
            GetString(el, "currencySymbol") ?? "$",
            GetString(el, "currencyCode") ?? "COP",
            GetDecimal(el, "defaultTaxRate", 19m),
            GetString(el, "taxName") ?? "IVA",
            GetString(el, "invoicePrefix") ?? "FACT",
            Math.Max(1, GetInt(el, "nextInvoiceNumber", 1)),
            GetString(el, "invoiceFooterMessage") ?? "Gracias por su compra.");
    }

    private static Ingredient? ParseIngredient(
        JsonElement el,
        int idx,
        Guid businessId,
        Dictionary<string, Guid> idMap,
        List<string> errors)
    {
        var name = GetString(el, "name");
        if (string.IsNullOrWhiteSpace(name))
        {
            errors.Add($"ingredients[{idx}].name es obligatorio.");
            return null;
        }

        var unitRaw = GetString(el, "purchasePackageUnit") ?? "g";
        if (!TryParseEnumFlex<UnitOfMeasure>(unitRaw, out var unit))
        {
            errors.Add($"ingredients[{idx}].purchasePackageUnit inválido: {unitRaw}.");
            return null;
        }

        try
        {
            var id = ResolveGuid(GetString(el, "id"), idMap);
            return new Ingredient(
                id,
                businessId,
                name,
                GetString(el, "category") ?? "Otros",
                GetDecimal(el, "purchasePackageQuantity", 1m),
                unit,
                GetDecimal(el, "purchaseCost", 1m),
                GetDecimal(el, "currentStock", 0m),
                GetDecimal(el, "minStockAlert", 0m),
                GetString(el, "notes"));
        }
        catch (Exception ex)
        {
            errors.Add($"ingredients[{idx}]: {ex.Message}");
            return null;
        }
    }

    private static Product? ParseProduct(
        JsonElement el,
        int idx,
        Guid businessId,
        Dictionary<string, Guid> idMap,
        List<string> warnings,
        List<string> errors)
    {
        var name = GetString(el, "name");
        if (string.IsNullOrWhiteSpace(name))
        {
            errors.Add($"products[{idx}].name es obligatorio.");
            return null;
        }

        var recipe = new List<RecipeIngredient>();
        if (el.TryGetProperty("ingredients", out var recArray) && recArray.ValueKind == JsonValueKind.Array)
        {
            foreach (var recEl in recArray.EnumerateArray())
            {
                var rawIngId = GetString(recEl, "ingredientId");
                if (string.IsNullOrWhiteSpace(rawIngId))
                {
                    warnings.Add($"products[{idx}] omitió un ingrediente sin ingredientId.");
                    continue;
                }
                var ingId = ResolveGuid(rawIngId, idMap);
                var unitRaw = GetString(recEl, "recipeUnit") ?? "g";
                if (!TryParseEnumFlex<UnitOfMeasure>(unitRaw, out var recipeUnit))
                    recipeUnit = UnitOfMeasure.G;

                recipe.Add(new RecipeIngredient(
                    ingId,
                    GetString(recEl, "name") ?? "Insumo",
                    Math.Max(0.0001m, GetDecimal(recEl, "quantity", 1m)),
                    recipeUnit,
                    Math.Max(0m, GetDecimal(recEl, "calculatedCost", 0m))));
            }
        }

        try
        {
            var id = ResolveGuid(GetString(el, "id"), idMap);
            return new Product(
                id,
                businessId,
                name,
                GetString(el, "category") ?? "Pasteles",
                recipe,
                Math.Max(0m, GetDecimal(el, "otherDirectCosts", 0m)),
                Math.Max(0.0001m, GetDecimal(el, "batchYieldUnits", 1m)),
                GetString(el, "yieldUnitName") ?? "unidades",
                GetDecimal(el, "suggestedMarginPercent", 50m),
                Math.Max(0m, GetDecimal(el, "sellingPrice", 0m)),
                GetString(el, "description"),
                GetString(el, "notes"),
                GetString(el, "imageUrl"));
        }
        catch (Exception ex)
        {
            errors.Add($"products[{idx}]: {ex.Message}");
            return null;
        }
    }

    private ProductionBatch? ParseBatch(
        JsonElement el,
        int idx,
        Guid businessId,
        Dictionary<string, Guid> idMap,
        List<string> errors)
    {
        var code = GetString(el, "batchCode") ?? $"IMP-{idx + 1:D3}";
        var rawProductId = GetString(el, "productId");
        var productId = ResolveGuid(rawProductId, idMap);
        var date = ParseDate(GetString(el, "date"), clock.Today);
        var status = TryParseEnumFlex<BatchStatus>(GetString(el, "status") ?? "completado", out var parsedStatus)
            ? parsedStatus
            : BatchStatus.Completado;

        try
        {
            var id = ResolveGuid(GetString(el, "id"), idMap);
            var totalUnits = Math.Max(0.0001m, GetDecimal(el, "totalUnitsProduced", 1m));
            var unitsSold = Math.Clamp(GetDecimal(el, "unitsSold", 0m), 0m, totalUnits);

            return new ProductionBatch(
                id,
                businessId,
                code,
                date,
                productId,
                GetString(el, "productName") ?? "Producto",
                Math.Max(0.0001m, GetDecimal(el, "numberOfBatches", 1m)),
                Math.Max(0.0001m, GetDecimal(el, "unitsPerBatch", totalUnits)),
                totalUnits,
                Math.Max(0m, GetDecimal(el, "totalSuppliesCost", 0m)),
                Math.Max(0m, GetDecimal(el, "costPerUnit", 0m)),
                unitsSold,
                GetString(el, "notes"),
                status);
        }
        catch (Exception ex)
        {
            errors.Add($"batches[{idx}]: {ex.Message}");
            return null;
        }
    }

    private Sale? ParseSale(
        JsonElement el,
        int idx,
        Guid businessId,
        Dictionary<string, Guid> idMap,
        List<ProductionBatch> batches,
        List<Product> products,
        List<string> errors)
    {
        var customerName = GetString(el, "customerName") ?? "Cliente";
        var saleNumber = GetString(el, "saleNumber") ?? $"V-IMP-{idx + 1:D3}";
        var date = ParseDate(GetString(el, "date"), clock.Today);

        var lines = new List<SaleLine>();
        if (el.TryGetProperty("items", out var itemsEl) && itemsEl.ValueKind == JsonValueKind.Array)
        {
            foreach (var it in itemsEl.EnumerateArray())
            {
                var prodId = ResolveGuid(GetString(it, "productId"), idMap);
                var prodName = GetString(it, "productName")
                    ?? products.FirstOrDefault(p => p.Id == prodId)?.Name
                    ?? "Producto";
                var qty = Math.Max(0.0001m, GetDecimal(it, "quantity", 1m));
                var unitCost = Math.Max(0m, GetDecimal(it, "unitCost", 0m));
                var unitPrice = Math.Max(0m, GetDecimal(it, "unitPrice", 0m));
                var calc = SalesService.CalculateSaleItemTotals(qty, unitCost, unitPrice);
                lines.Add(new SaleLine(prodId, prodName, qty, unitCost, unitPrice, calc.TotalPrice, calc.UnitProfit));
            }
        }

        if (lines.Count == 0)
        {
            errors.Add($"sales[{idx}]: debe incluir al menos un producto.");
            return null;
        }

        var allocations = new List<SaleAllocation>();
        if (el.TryGetProperty("allocations", out var allocsEl) && allocsEl.ValueKind == JsonValueKind.Array)
        {
            foreach (var a in allocsEl.EnumerateArray())
            {
                var bId = ResolveGuid(GetString(a, "batchId"), idMap);
                if (batches.Any(b => b.Id == bId) || !string.IsNullOrWhiteSpace(GetString(a, "batchId")))
                {
                    allocations.Add(new SaleAllocation(
                        bId,
                        Math.Max(0.0001m, GetDecimal(a, "units", 0m)),
                        Math.Max(0m, GetDecimal(a, "unitPrice", 0m))));
                }
            }
        }

        var method = TryParseEnumFlex<PaymentMethod>(GetString(el, "paymentMethod") ?? "Efectivo", out var pm)
            ? pm
            : PaymentMethod.Efectivo;
        var payStatus = TryParseEnumFlex<PaymentStatus>(GetString(el, "paymentStatus") ?? "Pagado", out var ps)
            ? ps
            : PaymentStatus.Pagado;

        var taxRate = Math.Max(0m, GetDecimal(el, "taxRatePercent", 0m));
        var totals = SalesService.CalculateSaleTotals(lines, taxRate);

        try
        {
            var id = ResolveGuid(GetString(el, "id"), idMap);
            var rawInvoiceId = GetString(el, "invoiceId");
            Guid? invoiceId = string.IsNullOrWhiteSpace(rawInvoiceId) ? null : ResolveGuid(rawInvoiceId, idMap);

            return new Sale(
                id,
                businessId,
                saleNumber,
                date,
                customerName,
                lines,
                totals.Subtotal,
                taxRate,
                totals.TaxAmount,
                totals.TotalAmount,
                totals.TotalCost,
                totals.NetProfit,
                method,
                payStatus,
                allocations,
                GetString(el, "customerPhone"),
                GetString(el, "customerEmail"),
                GetString(el, "notes"),
                invoiceId);
        }
        catch (Exception ex)
        {
            errors.Add($"sales[{idx}]: {ex.Message}");
            return null;
        }
    }

    private Invoice? ParseInvoice(
        JsonElement el,
        int idx,
        Guid businessId,
        Dictionary<string, Guid> idMap,
        BusinessProfile? business,
        List<string> errors)
    {
        var invoiceNumber = GetString(el, "invoiceNumber") ?? $"FACT-IMP-{idx + 1:D3}";
        var customerName = GetString(el, "customerName") ?? "Cliente";
        var issueDate = ParseDate(GetString(el, "issueDate"), clock.Today);
        var dueDate = ParseDate(GetString(el, "dueDate"), issueDate);

        var items = new List<InvoiceItem>();
        if (el.TryGetProperty("items", out var itemsEl) && itemsEl.ValueKind == JsonValueKind.Array)
        {
            foreach (var it in itemsEl.EnumerateArray())
            {
                var qty = Math.Max(0.0001m, GetDecimal(it, "quantity", 1m));
                var price = Math.Max(0m, GetDecimal(it, "unitPrice", 0m));
                var amount = Math.Round(qty * price, 2, MidpointRounding.AwayFromZero);
                items.Add(new InvoiceItem(
                    ResolveGuid(GetString(it, "id"), idMap),
                    GetString(it, "description") ?? "Producto",
                    qty,
                    price,
                    amount));
            }
        }

        if (items.Count == 0)
        {
            errors.Add($"invoices[{idx}]: debe tener al menos una partida.");
            return null;
        }

        var status = TryParseEnumFlex<InvoiceStatus>(GetString(el, "status") ?? "Emitida", out var st)
            ? st
            : InvoiceStatus.Emitida;

        try
        {
            var id = ResolveGuid(GetString(el, "id"), idMap);
            var rawSaleId = GetString(el, "saleId");
            Guid? saleId = string.IsNullOrWhiteSpace(rawSaleId) ? null : ResolveGuid(rawSaleId, idMap);

            return new Invoice(
                id,
                businessId,
                invoiceNumber,
                issueDate,
                dueDate,
                GetString(el, "businessName") ?? business?.BusinessName ?? "Dulcinea",
                GetString(el, "businessTaxId") ?? business?.TaxId ?? "",
                GetString(el, "businessAddress") ?? business?.Address ?? "",
                GetString(el, "businessPhone") ?? business?.Phone ?? "",
                GetString(el, "businessEmail") ?? business?.Email ?? "",
                customerName,
                items,
                Math.Max(0m, GetDecimal(el, "taxRatePercent", 0m)),
                GetString(el, "paymentMethod") ?? "Efectivo",
                status,
                GetString(el, "customerTaxId"),
                GetString(el, "customerAddress"),
                GetString(el, "customerPhone"),
                GetString(el, "customerEmail"),
                GetString(el, "notes"),
                saleId);
        }
        catch (Exception ex)
        {
            errors.Add($"invoices[{idx}]: {ex.Message}");
            return null;
        }
    }

    private WasteRecord? ParseWaste(
        JsonElement el,
        int idx,
        Guid businessId,
        Dictionary<string, Guid> idMap,
        List<string> errors)
    {
        var wasteType = TryParseEnumFlex<WasteType>(GetString(el, "type") ?? "merma_proceso", out var wt)
            ? wt
            : WasteType.MermaProceso;
        var reason = TryParseEnumFlex<WasteReason>(GetString(el, "reason") ?? "otro", out var wr)
            ? wr
            : WasteReason.Otro;

        try
        {
            var id = ResolveGuid(GetString(el, "id"), idMap);
            var rawItemId = GetString(el, "itemId");
            Guid? itemId = string.IsNullOrWhiteSpace(rawItemId) ? null : ResolveGuid(rawItemId, idMap);

            return new WasteRecord(
                id,
                businessId,
                ParseDate(GetString(el, "date"), clock.Today),
                wasteType,
                GetString(el, "itemName") ?? "Merma",
                Math.Max(0.0001m, GetDecimal(el, "quantity", 1m)),
                GetString(el, "unit") ?? "pza",
                Math.Max(0m, GetDecimal(el, "directCostLost", 0m)),
                Math.Max(0m, GetDecimal(el, "potentialRevenueLost", 0m)),
                reason,
                itemId,
                GetString(el, "notes"));
        }
        catch (Exception ex)
        {
            errors.Add($"wastes[{idx}]: {ex.Message}");
            return null;
        }
    }

    private static bool TryParseEnumFlex<TEnum>(string? raw, out TEnum value) where TEnum : struct, Enum
    {
        if (!string.IsNullOrWhiteSpace(raw))
        {
            var compact = new string(raw.Where(c => c != '_' && c != ' ' && c != '-').ToArray());
            if (Enum.TryParse(compact, ignoreCase: true, out value))
                return true;
        }

        value = default;
        return false;
    }

    private static DateOnly ParseDate(string? raw, DateOnly fallback) =>
        DateOnly.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.None, out var parsed)
            ? parsed
            : fallback;

    private static string? GetString(JsonElement el, string prop)
    {
        if (!el.TryGetProperty(prop, out var val)) return null;
        return val.ValueKind switch
        {
            JsonValueKind.String => val.GetString(),
            JsonValueKind.Number => val.GetRawText(),
            _ => null
        };
    }

    private static decimal GetDecimal(JsonElement el, string prop, decimal fallback)
    {
        if (!el.TryGetProperty(prop, out var val)) return fallback;
        if (val.ValueKind == JsonValueKind.Number && val.TryGetDecimal(out var num)) return num;
        if (val.ValueKind == JsonValueKind.String && decimal.TryParse(val.GetString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var parsed))
            return parsed;
        return fallback;
    }

    private static int GetInt(JsonElement el, string prop, int fallback)
    {
        if (!el.TryGetProperty(prop, out var val)) return fallback;
        if (val.ValueKind == JsonValueKind.Number && val.TryGetInt32(out var num)) return num;
        return fallback;
    }
}
