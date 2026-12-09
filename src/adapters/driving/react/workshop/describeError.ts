import { DomainError } from '../../../../domain/errors';

/**
 * Traduce cualquier error a una frase que una persona sin conocimientos
 * técnicos entienda: qué pasó y qué puede hacer. Nunca muestra códigos.
 */
export function describeError(error: unknown): string {
  if (error instanceof DomainError) {
    switch (error.code) {
      case 'NETWORK':
        return 'No pudimos conectar con el servidor. Revisa tu internet o espera unos segundos e inténtalo otra vez.';
      case 'HTTP_401':
      case 'UNAUTHENTICATED':
        return 'Tu sesión terminó. Entra de nuevo para seguir.';
      case 'INVALID_CREDENTIALS':
        return 'El correo o la contraseña no coinciden. Revísalos e inténtalo otra vez.';
      case 'ACCOUNT_LOCKED':
        return 'Hubo demasiados intentos. Espera unos minutos y vuelve a probar.';
      case 'REGISTRATION_DISABLED':
        return 'El registro abierto está cerrado en este servidor.';
      case 'INVALID_INVITE_CODE':
        return 'Necesitas un código de invitación válido para crear tu taller.';
      case 'HTTP_429':
        return 'Demasiados intentos seguidos. Espera un minuto y vuelve a intentar.';
      case 'INSUFFICIENT_STOCK':
        return 'No alcanza lo que hay para hacer esto. Revisa las existencias y vuelve a intentarlo.';
      case 'NOT_FOUND':
      case 'HTTP_404':
        return 'Eso ya no existe. Actualizamos la pantalla para que veas lo más reciente.';
      case 'DUPLICATE':
        return 'Eso ya estaba registrado.';
      case 'CONCURRENCY':
        return 'Alguien cambió esto al mismo tiempo. Actualizamos la pantalla; inténtalo de nuevo.';
      case 'INTERNAL_ERROR':
        return 'Algo falló de nuestro lado. Tus datos no se perdieron; inténtalo de nuevo en un momento.';
      default:
        if (error.code.startsWith('HTTP_5')) {
          return 'Algo falló de nuestro lado. Tus datos no se perdieron; inténtalo de nuevo en un momento.';
        }
        return error.message;
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Algo salió mal. Inténtalo de nuevo.';
}

/** Errores que indican que lo que la pantalla muestra quedó desactualizado. */
export function isStaleStateError(error: unknown): boolean {
  return (
    error instanceof DomainError &&
    ['INSUFFICIENT_STOCK', 'CONCURRENCY', 'NOT_FOUND', 'HTTP_404', 'DUPLICATE'].includes(error.code)
  );
}
