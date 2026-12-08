import React, { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { DulcineaLogoIcon } from '../../../../shared/ui';
import { useAuthStore } from './useAuthStore';
import { passwordProblem } from './passwordRules';

type Mode = 'login' | 'register';

const inputClass =
  'w-full min-h-[52px] rounded-2xl border border-dc-border bg-dc-input px-4 text-base text-dc-ink ' +
  'placeholder:text-dc-ink-subtle focus:outline-none focus:ring-2 focus:ring-dc-accent';

/**
 * Pantalla de acceso pensada para quien no sabe de tecnología: una sola cosa
 * por vez, letra grande, frases cortas y errores que dicen qué hacer.
 */
export const AuthScreen: React.FC = () => {
  const { login, register, busy, error, clearError } = useAuthStore();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const switchMode = (next: Mode) => {
    setMode(next);
    setLocalError(null);
    clearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setLocalError(null);

    if (mode === 'register') {
      const problem = passwordProblem(password);
      if (problem) {
        setLocalError(problem);
        return;
      }
      await register({ email, password, displayName, businessName, inviteCode });
    } else {
      await login(email, password);
    }
  };

  const shownError = localError ?? error;

  return (
    <main className="min-h-screen bg-dc-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-dc-card border border-dc-border rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <DulcineaLogoIcon size={64} />
          <h1 className="text-2xl font-semibold text-dc-ink">
            {mode === 'login' ? 'Entra a tu taller' : 'Crea tu taller'}
          </h1>
          <p className="text-base text-dc-ink-muted">
            {mode === 'login'
              ? 'Escribe tu correo y tu contraseña.'
              : 'Completa tus datos para empezar.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <>
              <label className="block space-y-1.5">
                <span className="text-base font-medium text-dc-ink">¿Cómo te llamas?</span>
                <input
                  className={inputClass}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-base font-medium text-dc-ink">¿Cómo se llama tu negocio?</span>
                <input
                  className={inputClass}
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  autoComplete="organization"
                  required
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-base font-medium text-dc-ink">Código de invitación (opcional)</span>
                <input
                  className={inputClass}
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Si el servidor es privado"
                  autoComplete="off"
                />
              </label>
            </>
          )}

          <label className="block space-y-1.5">
            <span className="text-base font-medium text-dc-ink">Tu correo</span>
            <input
              className={inputClass}
              type="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="nombre@correo.com"
              required
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-base font-medium text-dc-ink">Tu contraseña</span>
            <div className="relative">
              <input
                className={`${inputClass} pr-14`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center text-dc-ink-muted rounded-xl"
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {mode === 'register' && (
              <span className="block text-sm text-dc-ink-muted">
                Mínimo 8 letras o números, con al menos un número.
              </span>
            )}
          </label>

          {shownError && (
            <p
              role="alert"
              className="rounded-2xl border border-dc-danger-border bg-dc-danger-bg px-4 py-3 text-base text-dc-danger-text"
            >
              {shownError}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[56px] rounded-2xl bg-dc-brand hover:bg-dc-brand-hover text-white text-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {busy && <Loader2 className="w-5 h-5 animate-spin" />}
            {busy ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Crear mi taller'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
          className="w-full min-h-[48px] text-base text-dc-accent underline underline-offset-4"
        >
          {mode === 'login' ? 'Es mi primera vez: crear mi taller' : 'Ya tengo cuenta: entrar'}
        </button>
      </div>
    </main>
  );
};
