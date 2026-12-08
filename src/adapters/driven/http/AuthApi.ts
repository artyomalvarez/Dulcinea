import { DomainError } from '../../../domain/errors';
import { HttpClient } from './HttpClient';

export interface AuthUser {
  userId: string;
  businessId: string;
  email: string;
  displayName: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  businessName: string;
  inviteCode?: string;
}

/**
 * Cliente de /api/v1/auth. La sesión vive en una cookie HttpOnly que pone el
 * servidor; el frontend nunca ve ni guarda la contraseña ni un token.
 */
export class AuthApi {
  constructor(private readonly http: HttpClient) {}

  /** Devuelve la persona con sesión abierta, o null si no hay sesión. */
  async me(): Promise<AuthUser | null> {
    try {
      return await this.http.get<AuthUser>('/api/v1/auth/me');
    } catch (err) {
      if (err instanceof DomainError && (err.code === 'HTTP_401' || err.code === 'UNAUTHENTICATED')) {
        return null;
      }
      throw err;
    }
  }

  login(email: string, password: string): Promise<AuthUser> {
    return this.http.post<AuthUser>('/api/v1/auth/login', { email, password });
  }

  register(input: RegisterInput): Promise<AuthUser> {
    return this.http.post<AuthUser>('/api/v1/auth/register', input);
  }

  async logout(): Promise<void> {
    await this.http.post<void>('/api/v1/auth/logout');
  }
}
