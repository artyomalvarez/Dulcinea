# ADR-004: Testing y pruebas de arquitectura

## Contexto
Se requieren pruebas unitarias, de integración y de arquitectura para garantizar las reglas de dependencia y el comportamiento transaccional.

## Decisión
- **xUnit** para unit y integration.
- **NetArchTest** para reglas de arquitectura (Api → Application/Infrastructure → Domain; Domain sin dependencias).
- **Testcontainers** con SQL Server para pruebas de integración reales (aislamiento por negocio, concurrencia, idempotencia).
- No se usa MediatR al inicio: los casos de uso son clases simples con `ExecuteAsync`, más fáciles de rastrear y probar.

## Pendiente de confirmar
¿NetArchTest es aceptable, o prefieres otra herramienta de pruebas de arquitectura?


nececitamos xunit y el integracion test 
netarchtest y arquitectura hexagonal 