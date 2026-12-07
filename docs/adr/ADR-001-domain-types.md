# ADR-001: Tipos y value objects propios del dominio

## Contexto
El dominio actual usa tipos inferidos de Zod (`z.infer`) y números sueltos para dinero y fechas. El dominio no puede depender de Zod ni del navegador.

## Decisión
El dominio define sus propios tipos y value objects: `Money`, `DateOnly`, `Quantity`, `UnitOfMeasure`, `Id` (string marcada). Los DTO y esquemas Zod viven solo en los adaptadores. Los mappers de adaptador convierten entre dominio y DTO.

## Consecuencias
- `domain/` no importa `zod`.
- Los casos de usan trabajan con entidades de dominio, nunca con objetos Zod-inferidos.
- El redondeo de dinero se concentra en `Money` (ADR-004).
