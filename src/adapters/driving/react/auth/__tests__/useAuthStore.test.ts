import { describe, it, expect, vi, afterEach } from 'vitest';
import { DomainError } from '../../../../../domain/errors';
import { AuthApi, type AuthUser } from '../../../../driven/http/AuthApi';
import { HttpClient, setUnauthorizedListener } from '../../../../driven/http/HttpClient';
import { createAuthStore } from '../useAuthStore';
import { passwordProblem } from '../passwordRules';
import { useRemoteStore } from '../../workshop/remoteStore';

const user: AuthUser = { userId: 'u1', businessId: 'b1', email: 'ana@correo.com', displayName: 'Ana' };

function makeApi(overrides: Partial<Record<'me' | 'login' | 'register' | 'logout', unknown>> = {}) {
  return {
    me: vi.fn().mockResolvedValue(null),
    login: vi.fn().mockResolvedValue(user),
    register: vi.fn().mockResolvedValue(user),
    logout: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as never;
}

describe('store de sesión', () => {
  it('check(): sin sesión queda anónimo; con sesión queda autenticado', async () => {
    const anon = createAuthStore(makeApi());
    await anon.getState().check();
    expect(anon.getState().status).toBe('anonymous');

    const authed = createAuthStore(makeApi({ me: vi.fn().mockResolvedValue(user) }));
    await authed.getState().check();
    expect(authed.getState().status).toBe('authenticated');
    expect(authed.getState().user?.email).toBe('ana@correo.com');
  });

  it('check(): si el servidor no responde, muestra el motivo en palabras simples', async () => {
    const store = createAuthStore(makeApi({ me: vi.fn().mockRejectedValue(new DomainError('NETWORK', 'x')) }));
    await store.getState().check();
    expect(store.getState().status).toBe('anonymous');
    expect(store.getState().error).toMatch(/conectar con el servidor/);
  });

  it('login correcto autentica; incorrecto muestra un mensaje amable y no autentica', async () => {
    const ok = createAuthStore(makeApi());
    expect(await ok.getState().login(' ana@correo.com ', 'Clave1234')).toBe(true);
    expect(ok.getState().status).toBe('authenticated');

    const bad = createAuthStore(
      makeApi({ login: vi.fn().mockRejectedValue(new DomainError('INVALID_CREDENTIALS', 'x')) })
    );
    expect(await bad.getState().login('ana@correo.com', 'mala')).toBe(false);
    expect(bad.getState().status).not.toBe('authenticated');
    expect(bad.getState().error).toMatch(/correo o la contraseña/);
  });

  it('logout limpia la sesión Y los datos en pantalla', async () => {
    useRemoteStore.setState({ products: [{ id: 'p' } as never] });
    const store = createAuthStore(makeApi({ me: vi.fn().mockResolvedValue(user) }));
    await store.getState().check();
    await store.getState().logout();
    expect(store.getState().status).toBe('anonymous');
    expect(useRemoteStore.getState().products).toHaveLength(0);
  });

  it('logout cierra la pantalla aunque el servidor no responda', async () => {
    const store = createAuthStore(makeApi({ logout: vi.fn().mockRejectedValue(new Error('caído')) }));
    await store.getState().logout();
    expect(store.getState().status).toBe('anonymous');
  });

  it('register recorta espacios y envía inviteCode solo cuando tiene valor', async () => {
    const registerFn = vi.fn().mockResolvedValue(user);
    const store = createAuthStore(makeApi({ register: registerFn }));

    await store.getState().register({
      email: ' ana@correo.com ',
      password: 'Password1',
      displayName: ' Ana ',
      businessName: ' Dulcinea ',
      inviteCode: '  OBRADOR-2026  ',
    });

    expect(registerFn).toHaveBeenCalledWith({
      email: 'ana@correo.com',
      password: 'Password1',
      displayName: 'Ana',
      businessName: 'Dulcinea',
      inviteCode: 'OBRADOR-2026',
    });

    await store.getState().register({
      email: 'ana@correo.com',
      password: 'Password1',
      displayName: 'Ana',
      businessName: 'Dulcinea',
      inviteCode: '   ',
    });

    expect(registerFn).toHaveBeenLastCalledWith({
      email: 'ana@correo.com',
      password: 'Password1',
      displayName: 'Ana',
      businessName: 'Dulcinea',
      inviteCode: undefined,
    });
  });
});

describe('reglas de contraseña (iguales a las del servidor)', () => {
  it.each([
    ['corta1', /al menos 8/],
    ['sinnumeros', /un número/],
    ['SOLOMAYUS1', /minúscula/],
  ])('%s → mensaje claro', (pwd, expected) => {
    expect(passwordProblem(pwd)).toMatch(expected);
  });
  it('acepta una contraseña válida', () => {
    expect(passwordProblem('Pastel2026')).toBeNull();
  });
});

describe('HttpClient y la sesión', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    setUnauthorizedListener(null);
  });

  it('un 401 fuera de /auth avisa al oyente; dentro de /auth no', async () => {
    const listener = vi.fn();
    setUnauthorizedListener(listener);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    const http = new HttpClient('');

    await expect(http.get('/api/v1/sales')).rejects.toMatchObject({ code: 'HTTP_401' });
    expect(listener).toHaveBeenCalledTimes(1);

    await expect(http.post('/api/v1/auth/login', {})).rejects.toBeInstanceOf(DomainError);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('si no hay red, lanza un error NETWORK entendible', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(new HttpClient('').get('/api/v1/sales')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('AuthApi.me() devuelve null cuando no hay sesión (401)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 401 })));
    expect(await new AuthApi(new HttpClient('')).me()).toBeNull();
  });

  it('usa el código del servidor (ProblemDetails) y los errores de validación', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ errors: { Email: ['El correo no es válido.'] } }), { status: 400 })
      )
    );
    await expect(new HttpClient('').post('/api/v1/auth/register', {})).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'El correo no es válido.',
    });
  });
});
