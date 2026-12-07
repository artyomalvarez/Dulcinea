import { Id, Ingredient } from '../../../domain/model';

/** Puerto de salida: persistencia y consulta de insumos. */
export interface IngredientRepository {
  getAll(): Promise<Ingredient[]>;
  getById(id: Id): Promise<Ingredient | null>;
  save(ingredient: Ingredient): Promise<void>;
  delete(id: Id): Promise<void>;
}
