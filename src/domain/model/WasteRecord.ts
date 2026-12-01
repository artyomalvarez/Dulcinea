import { Id } from './Id';

export type WasteType = 'producto_danado' | 'insumo_vencido' | 'merma_proceso';

export type WasteReason =
  | 'quemado'
  | 'roto_deforme'
  | 'caducado'
  | 'derrame_accidente'
  | 'error_pesaje'
  | 'merma_horneado'
  | 'otro';

export interface WasteRecord {
  readonly id: Id;
  readonly date: string; // YYYY-MM-DD
  readonly type: WasteType;
  readonly itemId?: Id; // insumo o producto desperdiciado
  readonly itemName: string;
  readonly quantity: number;
  readonly unit: string;
  readonly directCostLost: number;
  readonly potentialRevenueLost: number;
  readonly reason: WasteReason;
  readonly notes?: string;
}
