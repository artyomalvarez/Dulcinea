import React, { useState } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  X,
  Settings,
  DatabaseBackup,
  Download,
  Upload,
  CheckCircle2,
  Sparkles,
  RotateCcw
} from 'lucide-react';
import { BusinessProfile } from '../entities';
import { recordBackupTimestamp } from '../shared/lib';
import { useWorkshop, describeError } from '../adapters/driving/react/workshop';
import { useSession } from '../adapters/driving/react/auth';
import { DulcineaBrand, ConfirmDialog, useModalA11y } from '../shared/ui';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  business: BusinessProfile;
  onSaveBusiness: (profile: BusinessProfile) => void;
  initialTab?: 'settings' | 'backup';
  onBackupDownloaded?: (isoTimestamp: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  business,
  onSaveBusiness,
  initialTab = 'settings',
  onBackupDownloaded,
}) => {
  const [activeTab, setActiveTab] = useState<'settings' | 'backup'>(initialTab);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);

  // Form State
  const [businessName, setBusinessName] = useState(business.businessName);
  const [tagline, setTagline] = useState(business.tagline);
  const [taxId, setTaxId] = useState(business.taxId);
  const [ownerName, setOwnerName] = useState(business.ownerName);
  const [phone, setPhone] = useState(business.phone);
  const [whatsapp, setWhatsapp] = useState(business.whatsapp);
  const [email, setEmail] = useState(business.email);
  const [address, setAddress] = useState(business.address);
  const [city, setCity] = useState(business.city);
  const [currencySymbol, setCurrencySymbol] = useState(business.currencySymbol);
  const [currencyCode, setCurrencyCode] = useState(business.currencyCode);
  const [defaultTaxRate, setDefaultTaxRate] = useState(business.defaultTaxRate);
  const [taxName, setTaxName] = useState(business.taxName);
  const [invoicePrefix, setInvoicePrefix] = useState(business.invoicePrefix);
  const [invoiceFooterMessage, setInvoiceFooterMessage] = useState(business.invoiceFooterMessage);

  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  React.useEffect(() => {
    setActiveTab(initialTab);
    setBusinessName(business.businessName);
    setTagline(business.tagline);
    setTaxId(business.taxId);
    setOwnerName(business.ownerName);
    setPhone(business.phone);
    setWhatsapp(business.whatsapp);
    setEmail(business.email);
    setAddress(business.address);
    setCity(business.city);
    setCurrencySymbol(business.currencySymbol);
    setCurrencyCode(business.currencyCode);
    setDefaultTaxRate(business.defaultTaxRate);
    setTaxName(business.taxName);
    setInvoicePrefix(business.invoicePrefix);
    setInvoiceFooterMessage(business.invoiceFooterMessage);
  }, [isOpen, initialTab, business]);

  useModalA11y(isOpen, onClose);

  const { exportBackup, importBackup, resetToDefaults, clearAllData, canResetData } = useWorkshop();
  const session = useSession();

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: BusinessProfile = {
      ...business,
      businessName: businessName.trim(),
      tagline: tagline.trim(),
      taxId: taxId.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      whatsapp: whatsapp.trim(),
      email: email.trim(),
      address: address.trim(),
      city: city.trim(),
      currencySymbol: currencySymbol.trim() || '$',
      currencyCode: currencyCode.trim() || 'MXN',
      defaultTaxRate: Number(defaultTaxRate),
      taxName: taxName.trim() || 'IVA',
      invoicePrefix: invoicePrefix.trim() || 'FACT-2026',
      invoiceFooterMessage: invoiceFooterMessage.trim(),
    };
    onSaveBusiness(updated);
    onClose();
  };

  const handleDownloadBackup = async () => {
    let jsonStr: string;
    try {
      jsonStr = await exportBackup();
    } catch (error) {
      toast.error(describeError(error));
      return;
    }
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dulcinea_backup_${format(new Date(), 'yyyy-MM-dd')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    const ts = recordBackupTimestamp();
    onBackupDownloaded?.(ts);
    toast.success('Respaldo JSON descargado.');
  };

  const handleImportBackup = async () => {
    if (!importText.trim()) return;
    let ok = false;
    try {
      ok = await importBackup(importText.trim());
    } catch (error) {
      toast.error(describeError(error));
    }
    if (ok) {
      setImportStatus('success');
      toast.success('Copia de seguridad restaurada con éxito.');
      setTimeout(() => {
        setImportStatus(null);
        onClose();
      }, 1200);
    } else {
      setImportStatus('error');
      toast.error('El archivo JSON de respaldo es inválido o está corrupto.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="bg-dc-card rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-dc-border my-auto max-h-[92vh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-dc-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-dc-input text-dc-accent flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-dc-ink font-serif">Configuración y Datos</h3>
              <p className="text-xs text-dc-ink-muted">
                Personaliza la información de tu negocio, moneda, impuestos y respalda tu información
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración"
            className="text-dc-ink-muted hover:text-dc-accent hover:bg-dc-input p-1.5 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex space-x-2 border-b border-dc-border pb-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-dc-brand text-white shadow-xs'
                : 'text-dc-ink-muted hover:bg-dc-input/80'
            }`}
          >
            Datos del Negocio y Moneda
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'backup'
                ? 'bg-dc-brand text-white shadow-xs'
                : 'text-dc-ink-muted hover:bg-dc-input/80'
            }`}
          >
            <DatabaseBackup className="w-3.5 h-3.5" />
            <span>Copia de Seguridad y Restauración</span>
          </button>
        </div>

        {/* Tab 1: Settings Form */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            {/* Live Brand Preview Banner */}
            <div className="p-3.5 rounded-2xl bg-[#fef3f0] border border-dc-border flex items-center justify-between shadow-xs">
              <DulcineaBrand iconSize={40} showSubtitle={true} currencyCode={currencyCode} />
              <span className="hidden sm:inline-block text-[10px] font-mono font-semibold text-dc-accent bg-dc-card px-2.5 py-1 rounded-lg border border-dc-border">
                Identidad de Marca
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-dc-accent mb-1">Nombre de la Repostería *</label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-dc-accent mb-1">Eslogan o Subtítulo</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Pastelería fina y bocadillos artesanales"
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-dc-accent mb-1">
                  NIT / Identificación Fiscal *
                </label>
                <input
                  type="text"
                  required
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="Ej: 901.452.389-1"
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-dc-accent mb-1">Símbolo de Moneda *</label>
                <input
                  type="text"
                  required
                  value={currencySymbol}
                  onChange={(e) => setCurrencySymbol(e.target.value)}
                  placeholder="$, €, COP"
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500 font-bold text-center"
                />
              </div>

              <div>
                <label className="block font-bold text-dc-accent mb-1">Código de Moneda</label>
                <input
                  type="text"
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value)}
                  placeholder="COP, USD, EUR"
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500 font-mono text-center"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-amber-50/50 p-3.5 rounded-2xl border border-amber-200/60">
              <div>
                <label className="block font-bold text-amber-950 mb-1">Nombre del Impuesto</label>
                <input
                  type="text"
                  value={taxName}
                  onChange={(e) => setTaxName(e.target.value)}
                  placeholder="IVA, IGV, ITBIS"
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-dc-card focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-bold text-amber-950 mb-1">Tasa de Impuesto por Defecto (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={defaultTaxRate}
                  onChange={(e) => setDefaultTaxRate(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-dc-card font-mono font-bold focus:outline-none focus:border-amber-500"
                />
                <span className="text-[10px] text-amber-800 mt-0.5 block">Usa 0% si tus postres están exentos</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-bold text-dc-accent mb-1">Titular / Chef Repostero</label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-bold text-dc-accent mb-1">Teléfono / WhatsApp</label>
                <input
                  type="tel"
                  placeholder="+57 300 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-bold text-dc-accent mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-dc-accent mb-1">Dirección del Taller / Local</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-bold text-dc-accent mb-1">Ciudad / Código Postal</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-dc-accent mb-1">Mensaje al Pie de Facturas</label>
              <input
                type="text"
                value={invoiceFooterMessage}
                onChange={(e) => setInvoiceFooterMessage(e.target.value)}
                placeholder="¡Gracias por permitirnos endulzar sus mejores momentos!"
                className="w-full px-3 py-2 rounded-xl border border-dc-border focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-dc-border">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-dc-border bg-dc-card text-dc-ink hover:bg-dc-input/70 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-dc-brand hover:bg-dc-brand-hover text-white font-bold shadow-sm cursor-pointer transition-all active:scale-95"
              >
                Guardar Ajustes
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Backup & Restore */}
        {activeTab === 'backup' && (
          <div className="space-y-4 text-xs">
            {/* Export */}
            <div className="p-4 bg-dc-card rounded-2xl border border-dc-border space-y-2 shadow-2xs">
              <h4 className="font-bold text-dc-ink text-sm flex items-center gap-1.5">
                <Download className="w-4 h-4 text-dc-accent" />
                <span>Exportar Copia de Seguridad Completa</span>
              </h4>
              <p className="text-dc-ink-muted leading-relaxed">
                Descarga un archivo JSON con todas tus recetas, costos de insumos, historial de lotes horneados, ventas y facturas emitidas.
              </p>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A542E] hover:bg-[#5C3D1E] text-white font-bold cursor-pointer shadow-xs transition-all active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar Archivo JSON de Respaldo</span>
              </button>
            </div>

            {/* Import */}
            <div className="p-4 bg-dc-card rounded-2xl border border-dc-border space-y-2 shadow-2xs">
              <h4 className="font-bold text-dc-ink text-sm flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-dc-ok-icon" />
                <span>Restaurar Copia de Seguridad</span>
              </h4>
              <p className="text-dc-ink-muted">
                Pega el contenido del archivo JSON respaldado para restaurar todos tus datos:
              </p>
              <textarea
                rows={4}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='Pega aquí el JSON {"version": "1.0", ...}'
                className="w-full p-2.5 rounded-xl border border-dc-border bg-dc-card font-mono text-[11px] text-dc-ink focus:outline-none focus:border-dc-danger-border"
              />

              {importStatus === 'success' && (
                <div className="p-2.5 rounded-xl bg-dc-ok-bg/40 text-dc-ok-text border border-[#E1E4D8] flex items-center gap-2 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-dc-ok-icon" />
                  <span>¡Datos restaurados con éxito!</span>
                </div>
              )}

              {importStatus === 'error' && (
                <div className="p-2.5 rounded-xl bg-dc-danger-bg/60 text-[#3E0605] border border-[#F5D9D8] font-bold">
                  El texto ingresado no es un archivo de respaldo JSON válido. Verifica el contenido.
                </div>
              )}

              <button
                type="button"
                onClick={handleImportBackup}
                disabled={!importText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6C855E] hover:bg-[#3F4534] disabled:opacity-50 text-white font-bold cursor-pointer transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importar y Aplicar Respaldo</span>
              </button>
            </div>

            {/* Reset / Start Empty Actions (solo existen en el modo de prueba local) */}
            {canResetData && (
            <div className="p-4 bg-dc-card rounded-2xl border border-dc-border space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-dc-border">
                <div>
                  <strong className="text-dc-ink block">Modo Demostración (sin servidor)</strong>
                  <span className="text-dc-ink-muted">
                    Estás usando datos locales guardados solo en este navegador. En el modo con cuenta cada taller empieza vacío.
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-dc-input text-dc-accent shrink-0">
                  Demo Local
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-dc-border">
                <div>
                  <strong className="text-dc-ink block">Restablecer Ejemplos de Fábrica</strong>
                  <span className="text-dc-ink-muted">
                    Recarga las recetas modelo (pastel, galletas y cupcakes)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmAction('reset')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-dc-border bg-dc-card text-dc-ink hover:bg-dc-input font-semibold cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-dc-accent" />
                  <span>Restablecer Ejemplos</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <strong className="text-dc-accent block">Empezar Taller en Blanco</strong>
                  <span className="text-dc-ink-muted">
                    Limpia todos los datos de demostración para registrar tu inventario y recetas reales
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmAction('clear')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-dc-danger-bg/60 hover:bg-dc-danger-bg text-dc-danger-text border border-[#F5D9D8] font-bold cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Vaciar Datos</span>
                </button>
              </div>
            </div>
            )}

            {/* Cuenta en línea */}
            {session.canLogout && (
              <div className="p-4 bg-dc-card rounded-2xl border border-dc-border space-y-3">
                <div>
                  <strong className="text-dc-ink block">Tu cuenta</strong>
                  <span className="text-dc-ink-muted">
                    {session.user ? `Sesión abierta como ${session.user.email}. ` : ''}
                    Tus datos están guardados en tu cuenta, no en este aparato.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void session.logout()}
                  className="inline-flex items-center justify-center min-h-[48px] px-5 rounded-xl border border-dc-border bg-dc-card text-dc-ink hover:bg-dc-input font-semibold cursor-pointer"
                >
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirmAction !== null}
        title={
          confirmAction === 'clear'
            ? 'Empezar taller completamente en blanco'
            : 'Restablecer datos de demostración'
        }
        description={
          confirmAction === 'clear'
            ? 'Se eliminarán todos los insumos, recetas, lotes, ventas, facturas y mermas actuales (se conservará el perfil de tu negocio). Te recomendamos exportar un respaldo JSON antes si deseas guardar algo.'
            : 'Se recargarán las recetas y datos modelo de Dulcinea, reemplazando los cambios actuales.'
        }
        confirmLabel={confirmAction === 'clear' ? 'Sí, vaciar taller' : 'Sí, restablecer'}
        variant={confirmAction === 'clear' ? 'danger' : 'warning'}
        onConfirm={async () => {
          try {
            if (confirmAction === 'clear') {
              await clearAllData();
              toast.success('Taller vaciado. ¡Listo para comenzar desde cero!');
              onClose();
            } else if (confirmAction === 'reset') {
              await resetToDefaults();
              toast.info('Datos restablecidos a los ejemplos de fábrica.');
              onClose();
            }
          } catch (error) {
            toast.error(describeError(error));
            setConfirmAction(null);
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};
