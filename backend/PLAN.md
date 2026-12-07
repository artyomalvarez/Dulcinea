# Plan de implementación del backend Dulcinea

## Estructura de la solución (Arquitectura Hexagonal — Puertos y Adaptadores)
```text
backend/
  Dulcinea.sln
  Directory.Build.props
  src/
    Dulcinea.Domain/            ← EL CENTRO (C# puro, cero dependencias externas)
      Entities/                 BusinessProfile, Ingredient, Product, ProductionBatch, Sale, Invoice, WasteRecord, InventoryMovement
      Enums/                    UnitOfMeasure, BatchStatus, MovementType, WasteType, WasteReason, InvoiceStatus, PaymentMethod, PaymentStatus
      Exceptions/               DomainException, InsufficientStockException, NotFoundException...
      ValueObjects/             Money, Quantity, UnitOfMeasureExtensions
      Services/                 CostCalculator, FifoAllocator, SalesService, StockService, BakerMathService

    Dulcinea.Application/       ← CASOS DE USO + PUERTOS (sin dependencias de infraestructura)
      Ports/
        In/                     I*UseCase (puertos primarios / de entrada)
        Out/                    I*Repository, IUnitOfWork, ICurrentBusiness, IElectronicInvoiceProvider, IIdempotencyStore
      Services/                 *Service (implementan Ports/In y orquestan Ports/Out)

    Dulcinea.Infrastructure/    ← ADAPTADORES DE SALIDA
      Persistence/              AppDbContext (PostgreSQL), configuraciones EF, repositorios, Migrations/
      Identity/                 ASP.NET Identity + ICurrentBusiness desde claims
      ElectronicInvoicing/      Puerto DIAN (stub y adaptador HTTP)
      Idempotency/              Almacén de Idempotency-Key (header + body)
      DependencyInjection.cs    registra adaptadores y servicios de aplicación

    Dulcinea.Api/               ← ADAPTADOR DE ENTRADA + ARRANQUE
      Controllers/              Controllers ASP.NET Core (/api/v1/*)
      Dtos/                     Requests y Responses HTTP
      Middleware/               GlobalExceptionHandler (ProblemDetails RFC 7807)
      Program.cs
      appsettings.json

  tests/
    Dulcinea.Domain.Tests/      xUnit: entidades, VO, conversión de unidades, FIFO, costos, totales
    Dulcinea.Application.Tests/ xUnit + Moq: servicios de aplicación mockeando Ports/Out
    Dulcinea.Api.Tests/         Testcontainers + PostgreSQL: aislamiento, concurrencia, idempotencia, API E2E
    Dulcinea.Architecture.Tests/NetArchTest: reglas estrictas de dependencias hexagonales
```

## Fases (una PR/commit por fase; `dotnet test` verde en cada una)

1. **Dominio + pruebas unitarias**: `Entities/`, `Enums/`, `Exceptions/`, `ValueObjects/`, `Services/`, `Dulcinea.Domain.Tests` y `Dulcinea.Architecture.Tests`.
2. **Puertos + Services + PostgreSQL/EF Core**: definir `Ports/In`, `Ports/Out` y `Services` en `Application`; implementar `AppDbContext` PostgreSQL, repositorios, `UnitOfWork`, `DependencyInjection.cs`, `docker-compose.yml` y migraciones iniciales; pruebas unitarias en `Application.Tests` con `Moq`.
3. **Controllers + Auth + DIAN + ProblemDetails + Scalar/OpenAPI**: `Controllers/` bajo `/api/v1`, `Dtos/`, ASP.NET Identity + cookie, `GlobalExceptionHandler` (`ProblemDetails`), puerto DIAN (`IElectronicInvoiceProvider`), soporte `Idempotency-Key` (header + body POST), OpenAPI + **Scalar** UI publicado.
4. **Pruebas de integración en `Dulcinea.Api.Tests` (Testcontainers PostgreSQL)**: aislamiento por negocio, concurrencia sobre último stock (`409`), idempotencia, atomicidad, reversión exacta.
5. **Importador de respaldo del frontend**: endpoint dedicado que valida el JSON (`dulcinea_app_store_v1`/`dulcecosto_*`), da resumen, no carga datos demo salvo endpoint explícito.
6. **Dockerfile + CI/CD Azure**: `dotnet build/test`, build del SPA, publicación conjunta.

## Criterios de aceptación
- Multi-tenant: `BusinessId` solo del token/cookie (`ICurrentBusiness`), nunca del cliente.
- Stock: libro de movimientos inmutable + saldo; sin editar existencias sin movimiento.
- Producción: snapshot de ingredientes/costos + descuento de stock en una sola transacción.
- Venta: FIFO, asignaciones guardadas, `409` `INSUFFICIENT_STOCK` sin cambios si falla; cancelación revierte exactamente.
- Factura: número único en servidor, restricción única, sin reutilizar números, más puerto DIAN (`IElectronicInvoiceProvider`).
- Idempotencia: `Idempotency-Key` soportada en header HTTP y en body POST con restricción única.
- Concurrencia: token de concurrencia PostgreSQL (`xmin`), `409` en conflicto.
- IDs servidor (GUID/ULID); fechas ISO 8601; `DateOnly` para negocio.
- Dinero `decimal(18,2)`, cantidades `decimal(18,4)`.
- OpenAPI/Swagger estable alineado con los DTOs de `src/adapters/driven/http/`.
