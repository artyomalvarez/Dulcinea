/**
 * Fecha en hora local, sin zona horaria ni hora. Sustituye a
 * toISOString().slice(0, 10) en dominio y aplicación.
 *
 * Formato: 'YYYY-MM-DD' (ISO 8601 date only).
 */
export class DateOnly {
  private constructor(
    readonly year: number,
    readonly month: number, // 1-12
    readonly day: number
  ) {}

  static fromISO(iso: string): DateOnly {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) {
      throw new Error(`Fecha inválida (se espera YYYY-MM-DD): ${iso}`);
    }
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) {
      throw new Error(`Fecha inválida: ${iso}`);
    }
    return new DateOnly(y, mo, d);
  }

  /** Fecha de hoy en la zona horaria local del entorno. */
  static today(): DateOnly {
    const now = new Date();
    return new DateOnly(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  toISODate(): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${this.year}-${pad(this.month)}-${pad(this.day)}`;
  }

  valueOf(): string {
    return this.toISODate();
  }

  equals(other: DateOnly): boolean {
    return this.year === other.year && this.month === other.month && this.day === other.day;
  }

  /** Compara esta fecha con otra: -1 menor, 0 igual, 1 mayor. */
  compareTo(other: DateOnly): number {
    if (this.year !== other.year) return this.year < other.year ? -1 : 1;
    if (this.month !== other.month) return this.month < other.month ? -1 : 1;
    if (this.day !== other.day) return this.day < other.day ? -1 : 1;
    return 0;
  }
}
