import { IS_REMOTE } from '../../../../shared/lib/dataSource';
import { useLocalWorkshop } from './useLocalWorkshop';
import { useRemoteWorkshop } from './useRemoteWorkshop';
import type { Workshop } from './types';

/**
 * Punto único por el que la UI lee y cambia los datos del taller.
 * La fuente se decide al compilar (VITE_DATA_SOURCE), por lo que la elección
 * del hook es constante durante toda la vida de la app (cumple las reglas de hooks).
 */
export const useWorkshop: () => Workshop = IS_REMOTE ? useRemoteWorkshop : useLocalWorkshop;
