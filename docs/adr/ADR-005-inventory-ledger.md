# ADR-005: Libro de movimientos de inventario (InventoryLedger)

## Contexto
Hoy el stock se edita directamente en el ingrediente sin rastro de qué operación lo causó, lo que impide auditoría y reversión exacta.

## Decisión
Se crea el puerto `InventoryLedger` con entradas inmutables (`type: 'entry' | 'exit_batch' | 'exit_waste' | 'adjustment' | 'reversal'`, referencia a lote/venta/merma, cantidad, unidad, fecha). Cada operación transaccional appende su movimiento y actualiza el saldo. Las reversiones usan el movimiento original, no el stock actual.

## Consecuencias
- `CancelBatch`, `CancelSale`, `DeleteWaste` reverten movimientos originales.
- El saldo de ingrediente se deriva del ledger (o se mantiene como caché de lectura).
