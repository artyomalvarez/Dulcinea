# Plan de implementación del backend Dulcinea

## Estructura de la solución
```
backend/
  Dulcinea.sln
  Directory.Build.props
  src/
    Dulcinea.Domain/            # núcleo puro: entidades, VO, servicios, errores (sin deps)
    Dulcinea.Application/       # casos de uso, puertos (interfaces), DTOs, validadores
    Dulcinea.Infrastructure/    # EF Core, repositorios, UnitOfWork, Identity, almacenamiento
    Dulcinea.Api/               # minimal APIs/controllers, ProblemDetails, Swagger, composición
  tests/
    Dulcinea.Tests.Unit/        # dominio: conversión unidades, FIFO, costos, totales
    Dulcinea.Tests.Integration/ # Testcontainers + SQL Server: aislamiento, concurrencia, idempotencia
    Dulcinea.Tests.Architecture/# NetArchTest: reglas de dependencia
```

## Fases (una PR/commit por fase; `dotnet test` verde en cada una)

1. **Dominio + pruebas unitarias**: entidades, VO (`Money`, `DateOnly`, `Quantity`), conversión de unidades, `FifoAllocator`, costos y totales, errores de dominio.
2. **Puertos + casos de uso + EF Core**: interfaces de repositorio/ledger, implementaciones con EF Core, migraciones iniciales, `UnitOfWork`.
3. **API + auth + ProblemDetails + OpenAPI**: minimal APIs bajo `/api/v1`, Identity + cookie, mapeo de errores a ProblemDetails, Swagger publicado.
4. **Pruebas de integración (Testcontainers)**: aislamiento por negocio, concurrencia sobre último stock, idempotencia, atomicidad, reversión exacta.
5. **Importador de respaldo del frontend**: valida el JSON del frontend (`dulcinea_app_store_v1`/`dulcecosto_*`), da resumen, no carga datos demo salvo endpoint explícito.
6. **Dockerfile + CI/CD Azure**: `dotnet build/test`, build del SPA, publicación conjunta a Azure App Service.

## Criterios de aceptación
- Multi-tenant: `BusinessId` solo del token/cookie, nunca del cliente.
- Stock: libro de movimientos inmutable + saldo; sin editar existencias sin movimiento.
- Producción: snapshot de ingredientes/costos + descuento de stock en una sola transacción.
- Venta: FIFO, asignaciones guardadas, 409 `InsufficientStock` sin cambios si falla; cancelación revierte exactamente.
- Factura: número único en servidor, restricción única, sin reutilizar números.
- Idempotencia: `Idempotency-Key` con restricción única.
- Concurrencia: `rowversion`, 409 en conflicto.
- IDs servidor (GUID/ULID); fechas ISO 8601; `DateOnly` para negocio.
- Dinero `decimal(18,2)`, cantidades `decimal(18,4)`.
- OpenAPI/Swagger estable para generar cliente TS.

## Decisiones abiertas (ver ADR)
- BD: SQL Server (por defecto) / pendiente confirmar.
- Auth: Identity + cookie (por defecto) / pendiente confirmar.
- Fiscal: factura interna + puerto DIAN stub / pendiente confirmar.
