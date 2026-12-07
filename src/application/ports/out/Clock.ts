import { DateOnly } from '../../../domain/model';

export interface Clock {
  today(): DateOnly;
}
