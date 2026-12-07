# ADR-004: Value object Money y redondeo

## Contexto
Los importes se manejan como números sueltos con redondeo disperso (`Math.round(x * 100) / 100`), sin una regla única ni conciencia de moneda.

## Decisión
Se crea `Money` en `domain/model/Money.ts`: `amount` (número) + `currency` (ISO 4217). `Money.round(amount, currency)` aplica decimales por moneda (COP = 0, otros = 2 por defecto, configurable). Todo cálculo de dinero pasa por `Money`.

## Consecuencias
- Un único punto de redondeo y moneda.
- Los adaptadores DTO siguen enviando números; el dominio opera con `Money` y los mappers convierten.
