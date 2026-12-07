import { BackupPort } from '../../../application/ports/out/BackupPort';
import { BatchRepository } from '../../../application/ports/out/BatchRepository';
import { BusinessRepository } from '../../../application/ports/out/BusinessRepository';
import { Clock } from '../../../application/ports/out/Clock';
import { DocumentNumberGenerator } from '../../../application/ports/out/DocumentNumberGenerator';
import { IdGenerator } from '../../../application/ports/out/IdGenerator';
import { IngredientRepository } from '../../../application/ports/out/IngredientRepository';
import { InventoryLedger } from '../../../application/ports/out/InventoryLedger';
import { InvoiceRepository } from '../../../application/ports/out/InvoiceRepository';
import { ProductRepository } from '../../../application/ports/out/ProductRepository';
import { UnitOfWork } from '../../../application/ports/out/UnitOfWork';
import { WasteRepository } from '../../../application/ports/out/WasteRepository';
import {
  BusinessProfile,
  DateOnly,
  Id,
  Ingredient,
  InventoryMovement,
  Invoice,
  Product,
  ProductionBatch,
  StockBalance,
  WasteRecord,
} from '../../../domain/model';
import { HttpClient } from './HttpClient';
import {
  BusinessProfileDto,
  ImportBackupResponseDto,
  IngredientDto,
  InventoryMovementDto,
  InvoiceDto,
  ProductDto,
  ProductionBatchDto,
  WasteDto,
} from './dtos';
import {
  toApiWasteReason,
  toApiWasteType,
  toDomainBatch,
  toDomainBusinessProfile,
  toDomainIngredient,
  toDomainInventoryMovement,
  toDomainInvoice,
  toDomainProduct,
  toDomainWaste,
} from './mappers';

export class HttpIngredientRepository implements IngredientRepository {
  constructor(private readonly http: HttpClient) {}

  async getAll(): Promise<Ingredient[]> {
    const dtos = await this.http.get<IngredientDto[]>('/api/v1/ingredients');
    return dtos.map(toDomainIngredient);
  }

  async getById(id: Id): Promise<Ingredient | null> {
    const dto = await this.http.getOrNull<IngredientDto>(`/api/v1/ingredients/${id}`);
    return dto ? toDomainIngredient(dto) : null;
  }

  async save(ingredient: Ingredient): Promise<void> {
    const existing = await this.getById(ingredient.id);
    if (existing) {
      await this.http.patch<IngredientDto>(`/api/v1/ingredients/${ingredient.id}`, {
        name: ingredient.name,
        category: ingredient.category,
        purchasePackageQuantity: ingredient.purchasePackageQuantity,
        purchasePackageUnit: ingredient.purchasePackageUnit,
        purchaseCost: ingredient.purchaseCost,
        minStockAlert: ingredient.minStockAlert ?? 0,
        notes: ingredient.notes,
      });
      return;
    }

    await this.http.post<IngredientDto>('/api/v1/ingredients', {
      name: ingredient.name,
      category: ingredient.category,
      purchasePackageQuantity: ingredient.purchasePackageQuantity,
      purchasePackageUnit: ingredient.purchasePackageUnit,
      purchaseCost: ingredient.purchaseCost,
      initialStock: ingredient.currentStock,
      minStockAlert: ingredient.minStockAlert ?? 0,
      notes: ingredient.notes,
    });
  }

  async delete(id: Id): Promise<void> {
    await this.http.delete(`/api/v1/ingredients/${id}`);
  }
}

export class HttpProductRepository implements ProductRepository {
  constructor(private readonly http: HttpClient) {}

  async getAll(): Promise<Product[]> {
    const dtos = await this.http.get<ProductDto[]>('/api/v1/products');
    return dtos.map(toDomainProduct);
  }

  async getById(id: Id): Promise<Product | null> {
    const dto = await this.http.getOrNull<ProductDto>(`/api/v1/products/${id}`);
    return dto ? toDomainProduct(dto) : null;
  }

  async save(product: Product): Promise<void> {
    const payload = {
      name: product.name,
      category: product.category,
      ingredients: product.ingredients.map((r) => ({
        ingredientId: r.ingredientId,
        quantity: r.quantity,
        recipeUnit: r.recipeUnit,
      })),
      otherDirectCosts: product.otherDirectCosts,
      batchYieldUnits: product.batchYieldUnits,
      yieldUnitName: product.yieldUnitName,
      suggestedMarginPercent: product.suggestedMarginPercent,
      sellingPrice: product.sellingPrice,
      description: product.description,
      notes: product.notes,
      imageUrl: product.imageUrl,
    };

    const existing = await this.getById(product.id);
    if (existing) {
      await this.http.patch<ProductDto>(`/api/v1/products/${product.id}`, payload);
      return;
    }

    await this.http.post<ProductDto>('/api/v1/products', payload);
  }

  async delete(id: Id): Promise<void> {
    await this.http.delete(`/api/v1/products/${id}`);
  }
}

export class HttpBatchRepository implements BatchRepository {
  constructor(private readonly http: HttpClient) {}

  async getAll(): Promise<ProductionBatch[]> {
    const dtos = await this.http.get<ProductionBatchDto[]>('/api/v1/production-batches');
    return dtos.map(toDomainBatch);
  }

  async getById(id: Id): Promise<ProductionBatch | null> {
    const dto = await this.http.getOrNull<ProductionBatchDto>(`/api/v1/production-batches/${id}`);
    return dto ? toDomainBatch(dto) : null;
  }

  async save(batch: ProductionBatch): Promise<void> {
    await this.http.post<ProductionBatchDto>(
      '/api/v1/production-batches',
      {
        productId: batch.productId,
        numberOfBatches: batch.numberOfBatches,
        date: batch.date,
        notes: batch.notes,
        idempotencyKey: batch.id,
      },
      { 'Idempotency-Key': batch.id }
    );
  }

  async delete(id: Id): Promise<void> {
    await this.http.delete(`/api/v1/production-batches/${id}`);
  }
}

export class HttpInvoiceRepository implements InvoiceRepository {
  constructor(private readonly http: HttpClient) {}

  async getAll(): Promise<Invoice[]> {
    const dtos = await this.http.get<InvoiceDto[]>('/api/v1/invoices');
    return dtos.map(toDomainInvoice);
  }

  async getById(id: Id): Promise<Invoice | null> {
    const dto = await this.http.getOrNull<InvoiceDto>(`/api/v1/invoices/${id}`);
    return dto ? toDomainInvoice(dto) : null;
  }

  async save(invoice: Invoice): Promise<void> {
    const existing = await this.getById(invoice.id);
    if (existing) {
      if (invoice.status === 'Anulada' && existing.status !== 'Anulada') {
        await this.http.post<InvoiceDto>(`/api/v1/invoices/${invoice.id}/void`);
      } else if (invoice.status === 'Pagada' && existing.status !== 'Pagada') {
        await this.http.post<InvoiceDto>(`/api/v1/invoices/${invoice.id}/pay`);
      }
      return;
    }

    await this.http.post<InvoiceDto>(
      '/api/v1/invoices',
      {
        customerName: invoice.customerName,
        items: invoice.items.map((it) => ({
          description: it.description,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
        })),
        paymentMethod: invoice.paymentMethod,
        issueDate: invoice.issueDate,
        dueDate: invoice.dueDate,
        taxRatePercent: invoice.taxRatePercent,
        customerTaxId: invoice.customerTaxId,
        customerAddress: invoice.customerAddress,
        customerPhone: invoice.customerPhone,
        customerEmail: invoice.customerEmail,
        notes: invoice.notes,
        saleId: invoice.saleId,
        idempotencyKey: invoice.id,
      },
      { 'Idempotency-Key': invoice.id }
    );
  }

  async delete(_id: Id): Promise<void> {
    // En el backend las facturas no se eliminan físicamente; se anulan con status 'Anulada'.
  }
}

export class HttpWasteRepository implements WasteRepository {
  constructor(private readonly http: HttpClient) {}

  async getAll(): Promise<WasteRecord[]> {
    const dtos = await this.http.get<WasteDto[]>('/api/v1/wastes');
    return dtos.map(toDomainWaste);
  }

  async getById(id: Id): Promise<WasteRecord | null> {
    const dto = await this.http.getOrNull<WasteDto>(`/api/v1/wastes/${id}`);
    return dto ? toDomainWaste(dto) : null;
  }

  async save(waste: WasteRecord): Promise<void> {
    await this.http.post<WasteDto>('/api/v1/wastes', {
      type: toApiWasteType(waste.type),
      itemId: waste.itemId,
      itemName: waste.itemName,
      quantity: waste.quantity,
      unit: waste.unit,
      reason: toApiWasteReason(waste.reason),
      date: waste.date,
      notes: waste.notes,
    });
  }

  async delete(id: Id): Promise<void> {
    await this.http.delete(`/api/v1/wastes/${id}`);
  }
}

export class HttpBusinessRepository implements BusinessRepository {
  constructor(private readonly http: HttpClient) {}

  async getProfile(): Promise<BusinessProfile | null> {
    const dto = await this.http.getOrNull<BusinessProfileDto>('/api/v1/business');
    return dto ? toDomainBusinessProfile(dto) : null;
  }

  async save(profile: BusinessProfile): Promise<void> {
    await this.http.put<BusinessProfileDto>('/api/v1/business', {
      businessName: profile.businessName,
      tagline: profile.tagline,
      taxId: profile.taxId,
      ownerName: profile.ownerName,
      phone: profile.phone,
      whatsapp: profile.whatsapp,
      email: profile.email,
      address: profile.address,
      city: profile.city,
      currencySymbol: profile.currencySymbol,
      currencyCode: profile.currencyCode,
      defaultTaxRate: profile.defaultTaxRate,
      taxName: profile.taxName,
      invoicePrefix: profile.invoicePrefix,
      invoiceFooterMessage: profile.invoiceFooterMessage,
    });
  }
}

export class HttpInventoryLedger implements InventoryLedger {
  constructor(
    private readonly http: HttpClient,
    private readonly ingredients: IngredientRepository
  ) {}

  async append(_movement: InventoryMovement): Promise<void> {
    // El backend registra automáticamente el ledger inmutable en cada transacción.
  }

  async getMovements(ingredientId?: Id): Promise<InventoryMovement[]> {
    const query = ingredientId ? `?ingredientId=${encodeURIComponent(ingredientId)}` : '';
    const dtos = await this.http.get<InventoryMovementDto[]>(`/api/v1/ingredients/movements${query}`);
    return dtos.map(toDomainInventoryMovement);
  }

  async getBalance(ingredientId: Id): Promise<StockBalance | null> {
    const ing = await this.ingredients.getById(ingredientId);
    if (!ing) return null;
    return {
      ingredientId: ing.id,
      quantity: ing.currentStock,
      unit: ing.purchasePackageUnit,
      updatedAt: DateOnly.today().toString(),
    };
  }
}

export class HttpBackupPort implements BackupPort {
  constructor(private readonly http: HttpClient) {}

  async exportBackup(): Promise<string> {
    const data = await this.http.get<unknown>('/api/v1/backup/export');
    return JSON.stringify(data, null, 2);
  }

  async importBackup(json: string): Promise<boolean> {
    const res = await this.http.post<ImportBackupResponseDto>('/api/v1/backup/import', {
      rawJson: json,
      dryRun: false,
    });
    return res.success;
  }
}

export class HttpIdGenerator implements IdGenerator {
  generate(): Id {
    return crypto.randomUUID();
  }
}

export class HttpClock implements Clock {
  today(): DateOnly {
    return DateOnly.today();
  }
}

export class HttpDocumentNumberGenerator implements DocumentNumberGenerator {
  private seq = 0;

  async nextNumber(_prefix: string): Promise<number> {
    this.seq += 1;
    return this.seq;
  }
}

export class HttpUnitOfWork implements UnitOfWork {
  run<T>(fn: () => Promise<T>): Promise<T> {
    return fn();
  }
}
