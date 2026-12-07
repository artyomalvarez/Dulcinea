import { Clock } from '../../../application/ports/out/Clock';
import { DateOnly } from '../../../domain/model';

export class SystemClock implements Clock {
  today(): DateOnly {
    return DateOnly.today();
  }
}
