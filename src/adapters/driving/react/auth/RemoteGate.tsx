import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { IS_REMOTE } from '../../../../shared/lib/dataSource';
import { DulcineaLogoIcon } from '../../../../shared/ui';
import { setUnauthorizedListener } from '../../../driven/http/HttpClient';
import { useRemoteStore } from '../workshop/remoteStore';
import { getRemoteWorkshop } from '../workshop/useRemoteWorkshop';
import { AuthScreen } from './AuthScreen';
import { useAuthStore } from './useAuthStore';

const Message: React.FC<{ title: string; hint?: string; action?: { label: string; onClick: () => void } }> = ({
  title,
  hint,
  action,
}) => (
  <main className="min-h-screen bg-dc-canvas flex items-center justify-center p-4">
    <div className="text-center space-y-4 max-w-sm" role="status" aria-live="polite">
      <DulcineaLogoIcon size={64} className="mx-auto" />
      <h1 className="text-xl font-semibold text-dc-ink">{title}</h1>
      {hint && <p className="text-base text-dc-ink-muted">{hint}</p>}
      {action ? (
        <button
          type="button"
          onClick={action.onClick}
          className="min-h-[52px] px-6 rounded-2xl bg-dc-brand hover:bg-dc-brand-hover text-white text-base font-semibold"
        >
          {action.label}
        </button>
      ) : (
        <Loader2 className="w-6 h-6 animate-spin mx-auto text-dc-accent" />
      )}
    </div>
  </main>
);

const RemoteGateInner: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const status = useAuthStore((s) => s.status);
  const check = useAuthStore((s) => s.check);
  const markAnonymous = useAuthStore((s) => s.markAnonymous);
  const dataStatus = useRemoteStore((s) => s.status);
  const dataError = useRemoteStore((s) => s.error);

  useEffect(() => {
    setUnauthorizedListener(markAnonymous);
    void check();
    return () => setUnauthorizedListener(null);
  }, [check, markAnonymous]);

  useEffect(() => {
    if (status === 'authenticated' && dataStatus === 'idle') {
      void getRemoteWorkshop().load();
    }
  }, [status, dataStatus]);

  if (status === 'checking') {
    return <Message title="Abriendo tu taller…" hint="Si tarda un poquito, es normal: el servidor se está despertando." />;
  }
  if (status === 'anonymous') return <AuthScreen />;

  if (dataStatus === 'error') {
    return (
      <Message
        title="No pudimos traer tus datos"
        hint={dataError ?? 'Inténtalo de nuevo en unos segundos.'}
        action={{ label: 'Intentar otra vez', onClick: () => void getRemoteWorkshop().load() }}
      />
    );
  }
  if (dataStatus !== 'ready') {
    return <Message title="Trayendo tus recetas y ventas…" />;
  }
  return <>{children}</>;
};

/**
 * En modo servidor exige sesión y carga los datos antes de mostrar la app.
 * En modo local no hace nada: deja pasar a la app como siempre.
 */
export const RemoteGate: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  IS_REMOTE ? <RemoteGateInner>{children}</RemoteGateInner> : <>{children}</>;
