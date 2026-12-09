import { create } from 'zustand';
import type { AuthApi, AuthUser, RegisterInput } from '../../../driven/http/AuthApi';
import { getRemoteServices } from '../../../../app/composition';
import { describeError } from '../workshop/describeError';
import { resetRemoteStore } from '../workshop/remoteStore';

export type AuthStatus = 'checking' | 'anonymous' | 'authenticated';

export interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  busy: boolean;
  error: string | null;
  /** Pregunta al servidor si ya hay una sesión abierta (al abrir la app). */
  check(): Promise<void>;
  login(email: string, password: string): Promise<boolean>;
  register(input: RegisterInput): Promise<boolean>;
  logout(): Promise<void>;
  /** El servidor dijo 401 en medio del uso: pedir el acceso otra vez. */
  markAnonymous(): void;
  clearError(): void;
}

type AuthPort = Pick<AuthApi, 'me' | 'login' | 'register' | 'logout'>;

export function createAuthStore(api: AuthPort) {
  return create<AuthState>()((set) => ({
    status: 'checking',
    user: null,
    busy: false,
    error: null,

    check: async () => {
      try {
        const user = await api.me();
        set({ status: user ? 'authenticated' : 'anonymous', user });
      } catch (error) {
        // Sin conexión o servidor dormido: se muestra la pantalla de acceso con el motivo.
        set({ status: 'anonymous', user: null, error: describeError(error) });
      }
    },

    login: async (email, password) => {
      set({ busy: true, error: null });
      try {
        const user = await api.login(email.trim(), password);
        set({ status: 'authenticated', user, busy: false });
        return true;
      } catch (error) {
        set({ busy: false, error: describeError(error) });
        return false;
      }
    },

    register: async (input) => {
      set({ busy: true, error: null });
      try {
        const trimmedInvite = input.inviteCode?.trim();
        const user = await api.register({
          ...input,
          email: input.email.trim(),
          displayName: input.displayName.trim(),
          businessName: input.businessName.trim(),
          inviteCode: trimmedInvite || undefined,
        });
        set({ status: 'authenticated', user, busy: false });
        return true;
      } catch (error) {
        set({ busy: false, error: describeError(error) });
        return false;
      }
    },

    logout: async () => {
      try {
        await api.logout();
      } catch {
        // Aunque el servidor no responda, esta pantalla debe cerrarse.
      }
      // Se borran los datos en pantalla para que la siguiente persona no vea los de esta.
      resetRemoteStore();
      set({ status: 'anonymous', user: null, error: null });
    },

    markAnonymous: () => {
      resetRemoteStore();
      set({ status: 'anonymous', user: null, error: 'Tu sesión terminó. Entra de nuevo para seguir.' });
    },

    clearError: () => set({ error: null }),
  }));
}

/** La API se resuelve al usarla, así el modo local nunca crea servicios HTTP. */
export const useAuthStore = createAuthStore({
  me: () => getRemoteServices().auth.me(),
  login: (email, password) => getRemoteServices().auth.login(email, password),
  register: (input) => getRemoteServices().auth.register(input),
  logout: () => getRemoteServices().auth.logout(),
});
