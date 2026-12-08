import { describe, it, expect } from 'vitest';
import { DomainError } from '../../../../../domain/errors';
import { describeError, isStaleStateError } from '../describeError';

describe('describeError', () => {
  it.each([
    ['NETWORK', /conectar con el servidor/],
    ['HTTP_401', /sesión terminó/],
    ['INVALID_CREDENTIALS', /correo o la contraseña/],
    ['ACCOUNT_LOCKED', /demasiados intentos/i],
    ['REGISTRATION_DISABLED', /registro abierto está cerrado/i],
    ['INVALID_INVITE_CODE', /código de invitación válido/i],
    ['HTTP_429', /Demasiados intentos seguidos/i],
    ['INSUFFICIENT_STOCK', /No alcanza/],
    ['HTTP_503', /de nuestro lado/],
  ])('traduce %s a una frase simple', (code, expected) => {
    expect(describeError(new DomainError(code, 'mensaje técnico'))).toMatch(expected);
  });

  it('nunca muestra códigos técnicos en los casos conocidos', () => {
    const text = describeError(new DomainError('INSUFFICIENT_STOCK', 'x'));
    expect(text).not.toMatch(/INSUFFICIENT|HTTP_|409/);
  });

  it('usa el mensaje del servidor cuando no hay traducción', () => {
    expect(describeError(new DomainError('INVALID_INPUT', 'El precio debe ser mayor que cero'))).toBe(
      'El precio debe ser mayor que cero'
    );
  });

  it('reconoce errores que dejan la pantalla desactualizada', () => {
    expect(isStaleStateError(new DomainError('CONCURRENCY', 'x'))).toBe(true);
    expect(isStaleStateError(new DomainError('NETWORK', 'x'))).toBe(false);
  });
});
