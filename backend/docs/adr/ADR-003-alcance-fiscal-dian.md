# ADR-003: Alcance fiscal (facturación interna vs DIAN)

## Contexto
Colombia usa DIAN para facturación electrónica. El modelo actual del frontend solo maneja facturas internas.

## Decisión
El backend emite **facturas internas** (número único, estados Emitida/Pagada/Anulada, sin reutilizar números). La facturación electrónica DIAN se delega a un puerto aparte `IElectronicInvoiceProvider` con una implementación stub (`NotImplementedElectronicInvoiceProvider`) que se conectará a un proveedor tecnológico en una fase posterior. No se promete integración fiscal aún.

## Reglas
- Números de factura generados en servidor, secuencia por negocio, restricción única en BD.
- `IElectronicInvoiceProvider` se invoca tras emitir una factura; si falla, la factura interna sigue existiendo (no bloquea el flujo principal).

## Pendiente de confirmar
¿El alcance inicial es solo factura interna, o quieres incluir el puerto DIAN desde la Fase 3?

se puede incluir el puerto de la dain y hacer facturazion electronica 
