import { IS_REMOTE } from '../../../../shared/lib/dataSource';
import { useAuthStore } from './useAuthStore';

/** Datos de la sesión para la UI (en modo local no hay sesión que cerrar). */
export function useSession() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  return { canLogout: IS_REMOTE, user, logout };
}
