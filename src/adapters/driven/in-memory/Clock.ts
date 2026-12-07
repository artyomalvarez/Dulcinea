import { Clock } from '../../../application/ports/out/Clock';
import { DateOnly } from '../../../domain/model';

export class InMemoryClock implements Clock {
  constructor(private readonly fixedToday?: DateOnly) {}
  today(): DateOnly {
    return this.fixedToday ?? DateOnly.today();
  }
}
