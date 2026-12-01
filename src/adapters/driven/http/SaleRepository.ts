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
    try {
      const dto = await this.http.get<SaleDto>(`/api/v1/sales/${id}`);
      return toDomainSale(dto);
    } catch (e) {
      // 404 → null
      return null;
    }
  }

  async save(sale: Sale): Promise<void> {
    await this.http.post<void>('/api/v1/sales', toDtoSale(sale));
  }

  async delete(id: Id): Promise<void> {
    await this.http.delete(`/api/v1/sales/${id}`);
  }
}
