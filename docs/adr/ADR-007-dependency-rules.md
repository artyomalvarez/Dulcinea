# ADR-007: Reglas de dependencia y lint de arquitectura

## Contexto
Hay que evitar que dominio y aplicación dependan de UI, infraestructura o adaptadores.

## Decisión
Se añade `dependency-cruiser` con reglas:
1. `domain` no importa `application`, `adapters`, React, Zustand, Zod, `localStorage`, `fetch`.
2. `application` importa solo `domain` y sus puertos.
3. `adapters` no importan entre sí; solo `app/composition.ts` conoce implementaciones concretas.
Se agrega `npm run lint` (tsc + dependency-cruiser) al CI y al script `lint`.

## Consecuencias
- Las capas son comprobables automáticamente en CI.
- Cambiar de `local` a `http` solo toca `app/composition.ts`.
