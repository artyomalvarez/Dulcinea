# ADR-002: Tipo Result para casos de uso

## Contexto
Los casos de uso deben devolver éxito o error de dominio de forma tipada, sin lanzar excepciones para flujo de control.

## Decisión
Se define `Result<T, E> = Ok<{ value: T }> | Err<{ error: E }>` en `domain/Result.ts`. Cada caso de uso tiene firma `execute(input): Promise<Result<Output, DomainError>>`, asíncrona aunque el adaptador local sea síncrono (para que el HTTP no obligue a reescribir).

## Consecuencias
- La UI (hooks) pattern-matches `ok`/`err` y mapea a estados de carga/error/éxito.
- `application/` depende solo de `domain` y sus puertos.
