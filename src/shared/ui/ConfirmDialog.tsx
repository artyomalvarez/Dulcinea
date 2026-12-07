import React from 'react';
import { AlertTriangle, HelpCircle, Trash2, X } from 'lucide-react';
import { useModalA11y } from './useModalA11y';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
  onConfirm,
  onCancel,
}) => {
  useModalA11y(isOpen, onCancel);

  if (!isOpen) return null;

  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  const iconBg = isDanger
    ? 'bg-dc-danger-bg text-dc-accent'
    : isWarning
    ? 'bg-dc-warn-bg/60 text-dc-accent'
    : 'bg-dc-input text-dc-accent';

  const confirmBtnStyle = isDanger
    ? 'bg-dc-brand-soft hover:bg-dc-brand text-white'
    : isWarning
    ? 'bg-[#7A542E] hover:bg-[#5C3D1E] text-white'
    : 'bg-dc-brand hover:bg-dc-brand-hover text-white';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={onCancel}
    >
      <div
        className="bg-dc-card rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-dc-border space-y-4 my-auto animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${iconBg}`}>
              {isDanger ? (
                <Trash2 className="w-5 h-5" />
              ) : isWarning ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <HelpCircle className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3
                id="confirm-dialog-title"
                className="text-base sm:text-lg font-bold text-dc-ink font-serif leading-snug"
              >
                {title}
              </h3>
              <p
                id="confirm-dialog-desc"
                className="text-xs text-dc-ink-muted leading-relaxed mt-1.5"
              >
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar diálogo"
            className="p-1.5 rounded-xl text-dc-ink-muted hover:text-dc-ink hover:bg-dc-input transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-dc-border">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-dc-card hover:bg-dc-input/80 text-dc-ink border border-dc-border text-xs font-bold transition-all cursor-pointer active:scale-95"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onCancel();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95 ${confirmBtnStyle}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
