import { Id } from '../../../domain/model';

export interface IdGenerator {
  generate(): Id;
}
