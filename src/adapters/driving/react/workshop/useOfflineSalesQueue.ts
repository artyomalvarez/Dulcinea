import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { DomainError } from '../../../../domain/errors';
import type { Sale } from '../../../../entities';
import { describeError } from './describeError';
import {
  enqueueOfflineSale,
  getQueuedOfflineSales,
  removeQueuedOfflineSale,
} from './offlineSalesQueue';

/**
 * Cola local para ventas registradas sin internet en modo servidor (`http`).
 * Se sincroniza automáticamente al volver la conexión usando el `sale.id` como idempotencia.
 */
export function useOfflineSalesQueue(
  enabled: boolean,
  businessId: string,
  saveSale: (sale: Sale) => Promise<void>
) {
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncingRef = useRef(false);

  const refreshCount = useCallback(() => {
    if (!enabled || !businessId) {
      setPendingCount(0);
      return;
    }
    setPendingCount(getQueuedOfflineSales(businessId).length);
  }, [enabled, businessId]);

  useEffect(() => {
    refreshCount();
  }, [refreshCount]);

  const syncNow = useCallback(async () => {
    if (!enabled || !businessId || syncingRef.current) return;
    const queued = getQueuedOfflineSales(businessId);
    if (queued.length === 0) return;

    syncingRef.current = true;
    setIsSyncing(true);
    let synced = 0;

    try {
      for (const item of queued) {
        try {
          await saveSale(item.sale);
          removeQueuedOfflineSale(businessId, item.sale.id);
          synced++;
        } catch (error) {
          if (error instanceof DomainError && error.code === 'NETWORK') {
            break;
          }
          // Error definitivo (p. ej. falta de stock al reconectar): se retira para no bloquear otras ventas.
          removeQueuedOfflineSale(businessId, item.sale.id);
          toast.error(`Una venta guardada sin internet no pudo aplicarse: ${describeError(error)}`);
        }
      }

      if (synced > 0) {
        toast.success(
          synced === 1
            ? '1 venta guardada sin internet se envió correctamente.'
            : `${synced} ventas guardadas sin internet se enviaron correctamente.`
        );
      }
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
      refreshCount();
    }
  }, [enabled, businessId, saveSale, refreshCount]);

  useEffect(() => {
    if (!enabled || !businessId) return;
    const handleOnline = () => {
      void syncNow();
    };
    window.addEventListener('online', handleOnline);
    if (typeof navigator === 'undefined' || navigator.onLine) {
      void syncNow();
    }
    return () => window.removeEventListener('online', handleOnline);
  }, [enabled, businessId, syncNow]);

  const enqueueIfOffline = useCallback(
    (sale: Sale, error: unknown): boolean => {
      if (!enabled || !businessId) return false;
      const isNetwork =
        (error instanceof DomainError && error.code === 'NETWORK') ||
        (typeof navigator !== 'undefined' && navigator.onLine === false);
      if (!isNetwork) return false;

      const updated = enqueueOfflineSale(businessId, sale);
      setPendingCount(updated.length);
      return true;
    },
    [enabled, businessId]
  );

  return { pendingCount, isSyncing, enqueueIfOffline, syncNow };
}
