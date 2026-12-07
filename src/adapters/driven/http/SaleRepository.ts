import { SaleRepository } from '../../../application/ports/out/SaleRepository';
import { Sale, Id } from '../../../domain/model';
import { HttpClient } from './HttpClient';
import { SaleDto } from './dtos';
import { toDomainSale, toDtoSale } from './mappers';

export class HttpSaleRepository implements SaleRepository {
  constructor(private readonly http: HttpClient) {}

  async getAll(): Promise<Sale[]> {
    const dtos = await this.http.get<SaleDto[]>('/api/v1/sales');
    return dtos.map(toDomainSale);
  }

  async getById(id: Id): Promise<Sale | null> {
    const dto = await this.http.getOrNull<SaleDto>(`/api/v1/sales/${id}`);
    return dto ? toDomainSale(dto) : null;
  }

  async save(sale: Sale): Promise<void> {
    const dto = toDtoSale(sale);
    await this.http.post<SaleDto>(
      '/api/v1/sales',
      {
        ...dto,
        items: dto.items.map((it) => ({
          ...it,
          overrideUnitPrice: it.unitPrice,
        })),
        idempotencyKey: sale.id,
      },
      { 'Idempotency-Key': sale.id }
    );
  }

  async delete(id: Id): Promise<void> {
    await this.http.delete(`/api/v1/sales/${id}`);
  }
}
