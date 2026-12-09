import { DomainError } from '../../../domain/errors';

type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;

/**
 * Registra un oyente que se invoca cuando una petición (que no sea de /auth)
 * responde 401: la sesión terminó y la UI debe volver a pedir el acceso.
 */
export function setUnauthorizedListener(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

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
    let res: Response;
    try {
      res = await fetch(url, {
        credentials: 'include',
        ...init,
        headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      });
    } catch {
      // fetch solo lanza cuando no hay red o el servidor no responde.
      throw new DomainError('NETWORK', 'No pudimos conectar con el servidor.');
    }
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      if (res.status === 401 && !url.includes('/api/v1/auth/')) {
        unauthorizedListener?.();
      }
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
  /** Extensión del backend (GlobalExceptionHandler): código estable del error. */
  code?: string;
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
  // Errores de validación de ASP.NET (400 con diccionario `errors`).
  const firstValidation = payload?.errors ? Object.values(payload.errors).flat()[0] : undefined;
  if (firstValidation && !payload?.code) {
    return new DomainError('VALIDATION_ERROR', firstValidation);
  }
  const code = payload?.code ?? payload?.type ?? `HTTP_${status}`;
  const message = payload?.detail ?? payload?.title ?? `Error HTTP ${status}`;
  return new DomainError(code, message);
}
