# ADR-005: Idempotencia y concurrencia

## Contexto
Los reintentos del cliente no deben crear ventas/lotes/facturas duplicadas, y dos operaciones simultáneas sobre el último stock no pueden venderlo dos veces.

## Decisión
- **Idempotencia**: header `Idempotency-Key` en POST de ventas, lotes de producción y facturas. Tabla `IdempotencyKey` con restricción única (`BusinessId`, `Key`, `Endpoint`). Se devuelve el resultado guardado si la clave ya existe.
- **Concurrencia**: columna `rowversion` en entidades con stock (lotes, ingredientes) y control optimista en EF Core. Dos ventas simultáneas sobre el mismo saldo: una gana, la otra recibe 409.

## Pendiente de confirmar
¿La clave de idempotencia via header es suficiente, o prefieres también soportarla en el cuerpo del POST?


si porfa pendiente soportarla en el cuerpo del post 