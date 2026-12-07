# ADR-003: Identificadores, fechas y numeración de documentos

## Contexto
Los componentes generan IDs con `Date.now()` y números con `count + 1`, lo que no es seguro ni único en entorno concurrente.

## Decisión
Se crean puertos `IdGenerator`, `Clock` y `DocumentNumberGenerator`. El adaptador `system` implementa `IdGenerator` con `crypto.randomUUID()`, `Clock` con `new Date()` convertido a `DateOnly` en hora local, y `DocumentNumberGenerator` incrementando un contador atómicamente. Queda prohibido `Date.now()`, `Math.random()`, `new Date()` y `toISOString().slice(0,10)` en dominio y aplicación.

## Consecuencias
- Los IDs y fechas los genera la infraestructura, no la UI ni el dominio.
- `VITE_DATA_SOURCE=http` delega la numeración al backend a través del mismo puerto.
