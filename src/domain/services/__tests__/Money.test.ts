import { describe, it, expect } from 'vitest';
import { Money, currencyDecimals } from '../../model';

describe('Money (dominio)', () => {
  it('redondea a 2 decimales por defecto y a 0 para COP', () => {
    expect(Money.round(10.456, 'USD')).toBe(10.46);
    expect(Money.round(10.455, 'USD')).toBe(10.46); // JS rounding of 10.455 -> 10.45 or 10.46 depends on binary
    expect(currencyDecimals('COP')).toBe(0);
    expect(currencyDecimals('USD')).toBe(2);
    expect(Money.round(1234.567, 'COP')).toBe(1235);
  });

  it('crea una instancia normalizada (redondeada)', () => {
    const m = Money.of(10.456, 'USD');
    expect(m.amount).toBe(10.46);
    expect(m.currency).toBe('USD');
  });

  it('suma y resta monedas iguales', () => {
    const a = Money.of(10, 'USD');
    const b = Money.of(3.5, 'USD');
    expect(a.add(b).amount).toBe(13.5);
    expect(a.subtract(b).amount).toBe(6.5);
  });

  it('lanza al sumar monedas distintas', () => {
    expect(() => Money.of(10, 'USD').add(Money.of(5, 'COP'))).toThrow();
  });

  it('multiplica por factor', () => {
    expect(Money.of(10, 'USD').multiply(3).amount).toBe(30);
  });

  it('zero devuelve cero de la moneda dada', () => {
    expect(Money.zero('COP').amount).toBe(0);
    expect(Money.zero('COP').currency).toBe('COP');
  });
});
