# ADR-001: Base de datos

## Contexto
El backend necesita una base de datos relacional para garantizar transacciones atómicas, numeración única de documentos y aislamiento por negocio.

## Decisión
Motor: **SQL Server** (Azure SQL / SQL Server en contenedor para desarrollo). ORM: **EF Core 8**. Es la opción más simple en el ecosistema .NET y encaja con el despliegue planeado en Azure App Service. Se usará un solo esquema con filtro global de consulta (`BusinessId`) para aislamiento multi-tenant.

## Alternativas consideradas
- PostgreSQL: válida, pero requiere proveedor adicional y no hay ventaja clara para este dominio.
- SQLite: insuficiente para concurrencia y multi-tenant real.

## Pendiente de confirmar
¿Está de acuerdo con SQL Server? Si prefieres PostgreSQL, cámbialo aquí y ajusto los providers de EF Core.

postgresql por favor 
