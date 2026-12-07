import { DomainError } from '../../../domain/errors';

/**
 * Cliente HTTP centralizado.
 * Lee VITE_API_BASE_URL, envía cookies HttpOnly (credentials: 'include')
 * y nunca envía secretos del backend.
 */
export class HttpClient {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl ?? import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
  }

  private async request<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
    const url = typeof input === 'string' ? this.baseUrl + input : input.toString();
    const res = await fetch(url, {
      credentials: 'include',
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      throw mapHttpError(res.status, payload);
    }
    if (res.status === 204) return undefined as T;
    return res.json();
  }

  get<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: 'GET' });
  }

  async getOrNull<T>(path: string): Promise<T | null> {
    try {
      return await this.get<T>(path);
    } catch (err) {
      if (err instanceof DomainError && (err.code === 'NOT_FOUND' || err.code === 'HTTP_404')) {
        return null;
      }
      throw err;
    }
  }

  post<T, Body = unknown>(path: string, body?: Body, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(path, {
      method: 'POST',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  put<T, Body = unknown>(path: string, body: Body, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(path, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });
  }

  patch<T, Body = unknown>(path: string, body: Body, headers?: Record<string, string>): Promise<T> {
    return this.request<T>(path, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body),
    });
  }

  delete(path: string): Promise<void> {
    return this.request<void>(path, { method: 'DELETE' });
  }
}

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  errors?: Record<string, string[]>;
}

/**
 * Mapea respuestas de error del backend (RFC 7807 ProblemDetails) a errores
 * de dominio, preservando el código y el mensaje del servidor para que la UI
 * no conozca detalles HTTP.
 */
export function mapHttpError(status: number, payload: ProblemDetails): DomainError {
  const code = payload?.type ?? `HTTP_${status}`;
  const message = payload?.detail ?? payload?.title ?? `Error HTTP ${status}`;
  return new DomainError(code, message);
}
