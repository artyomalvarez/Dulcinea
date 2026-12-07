import { Clock } from '../../../application/ports/out/Clock';
import { DateOnly } from '../../../domain/model';

export class LocalStorageClock implements Clock {
  today(): DateOnly {
    return DateOnly.today();
  }
}
