import { IngredientRepository } from '../../../application/ports/out/IngredientRepository';
import { Ingredient, Id } from '../../../domain/model';
import { LocalStorageRepository } from './repository';
import { KEYS } from './keys';

export class LocalStorageIngredientRepository
  extends LocalStorageRepository<Ingredient>
  implements IngredientRepository
{
  constructor() {
    super(KEYS.INGREDIENTS);
  }
}
