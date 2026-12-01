import { SaleRepository } from '../../../application/ports/out/SaleRepository';
import { Sale } from '../../../domain/model';
import { LocalStorageRepository } from './repository';
import { KEYS } from './keys';

export class LocalStorageSaleRepository
  extends LocalStorageRepository<Sale>
  implements SaleRepository
{
  constructor() {
    super(KEYS.SALES);
  }
}
