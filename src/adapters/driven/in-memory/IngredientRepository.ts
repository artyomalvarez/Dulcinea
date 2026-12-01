import { IngredientRepository } from '../../../application/ports/out/IngredientRepository';
import { Ingredient, Id } from '../../../domain/model';
import { InMemoryRepository } from './repository';

export class InMemoryIngredientRepository
  extends InMemoryRepository<Ingredient>
  implements IngredientRepository
{}
