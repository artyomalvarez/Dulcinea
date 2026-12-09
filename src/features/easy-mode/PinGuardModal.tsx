import React, { useEffect, useState } from 'react';
import { Lock, Delete, X, Check } from 'lucide-react';
import { useModalA11y } from '../../shared/ui';
import { isValidPinFormat } from './easyModePrefs';

interface PinGuardModalProps {
  isOpen: boolean;
  mode: 'verify' | 'setup';
  title?: string;
  description?: string;
  onVerify?: (pin: string) => boolean;
  onSaveNewPin?: (pin: string) => void;
  onCancel: () => void;
}

export const PinGuardModal: React.FC<PinGuardModalProps> = ({
  isOpen,
  mode,
  title,
  description,
  onVerify,
  onSaveNewPin,
  onCancel,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPin('');
    setError(null);
  }, [isOpen]);

  useModalA11y(isOpen, onCancel);

  if (!isOpen) return null;

  const appendDigit = (digit: string) => {
    if (pin.length >= 6) return;
    setError(null);
    setPin((prev) => prev + digit);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!isValidPinFormat(pin)) {
      setError('Escribe entre 4 y 6 números.');
      return;
    }

    if (mode === 'setup') {
      onSaveNewPin?.(pin);
      return;
    }

    if (onVerify && !onVerify(pin)) {
      setError('Ese PIN no coincide. Intenta otra vez.');
      setPin('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm bg-dc-card rounded-3xl border border-dc-border shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-dc-brand text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-dc-ink">
                {title ?? (mode === 'setup' ? 'Crear PIN de dueña' : 'PIN de la dueña')}
              </h3>
              <p className="text-xs text-dc-ink-muted">
                {description ??
                  (mode === 'setup'
                    ? 'Elige 4 a 6 números para proteger finanzas, facturas y salidas.'
                    : 'Ingresa tu PIN numérico para entrar aquí.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg text-dc-ink-muted hover:text-dc-ink cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setError(null);
              setPin(e.target.value.replace(/\D/g, '').slice(0, 6));
            }}
            placeholder="••••"
            autoFocus
            className="w-full min-h-[56px] text-center text-2xl font-mono tracking-[0.5em] rounded-2xl border border-dc-border bg-dc-input text-dc-ink focus:outline-none focus:ring-2 focus:ring-dc-brand"
          />

          {/* Teclado numérico táctil grande */}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => appendDigit(digit)}
                className="min-h-[52px] rounded-2xl bg-dc-elevated hover:bg-dc-hover border border-dc-border text-xl font-bold text-dc-ink cursor-pointer active:scale-95 transition-transform"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setError(null);
                setPin((prev) => prev.slice(0, -1));
              }}
              aria-label="Borrar último dígito"
              className="min-h-[52px] rounded-2xl bg-dc-elevated hover:bg-dc-hover border border-dc-border flex items-center justify-center text-dc-ink-muted cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => appendDigit('0')}
              className="min-h-[52px] rounded-2xl bg-dc-elevated hover:bg-dc-hover border border-dc-border text-xl font-bold text-dc-ink cursor-pointer active:scale-95 transition-transform"
            >
              0
            </button>
            <button
              type="submit"
              aria-label="Confirmar PIN"
              className="min-h-[52px] rounded-2xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <Check className="w-6 h-6" />
            </button>
          </div>

          {error && (
            <p role="alert" className="text-sm font-semibold text-dc-danger-text text-center">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};
