import { UnitOfWork } from '../../../application/ports/out/UnitOfWork';
import {
  IngredientRepository,
  ProductRepository,
  BatchRepository,
  SaleRepository,
  InvoiceRepository,
  WasteRepository,
  BusinessRepository,
} from '../../../application/ports/out';
import { InventoryLedger } from '../../../application/ports/out/InventoryLedger';
import { DocumentNumberGenerator } from '../../../application/ports/out/DocumentNumberGenerator';

export type Snapshotable = { snapshot: () => unknown[]; restore: (items: unknown[]) => void };

export class InMemoryUnitOfWork implements UnitOfWork {
  constructor(
    private readonly repositories: {
      ingredients: IngredientRepository;
      products: ProductRepository;
      batches: BatchRepository;
      sales: SaleRepository;
      invoices: InvoiceRepository;
      wastes: WasteRepository;
      business: BusinessRepository;
    },
    private readonly ledger: InventoryLedger,
    private readonly numbers: DocumentNumberGenerator
  ) {}

  private async snap(): Promise<unknown[][]> {
    return [
      await this.repositories.ingredients.getAll(),
      await this.repositories.products.getAll(),
      await this.repositories.batches.getAll(),
      await this.repositories.sales.getAll(),
      await this.repositories.invoices.getAll(),
      await this.repositories.wastes.getAll(),
      (this.ledger as unknown as Snapshotable).snapshot(),
      (this.numbers as unknown as Snapshotable).snapshot(),
    ];
  }

  private restore(snap: unknown[][]): void {
    const [ingredients, products, batches, sales, invoices, wastes, ledger, numbers] = snap;
    (this.repositories.ingredients as unknown as Snapshotable).restore(ingredients ?? []);
    (this.repositories.products as unknown as Snapshotable).restore(products ?? []);
    (this.repositories.batches as unknown as Snapshotable).restore(batches ?? []);
    (this.repositories.sales as unknown as Snapshotable).restore(sales ?? []);
    (this.repositories.invoices as unknown as Snapshotable).restore(invoices ?? []);
    (this.repositories.wastes as unknown as Snapshotable).restore(wastes ?? []);
    (this.ledger as unknown as Snapshotable).restore(ledger ?? []);
    (this.numbers as unknown as Snapshotable).restore(numbers ?? []);
  }

  async run<T>(fn: () => Promise<T>): Promise<T> {
    const snap = await this.snap();
    try {
      return await fn();
    } catch (err) {
      this.restore(snap);
      throw err;
    }
  }
}
