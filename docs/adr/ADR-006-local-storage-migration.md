# ADR-006: Migración de localStorage sin borrar datos

## Contexto
Hay dos capas de persistencia: `zustand/persist` (clave `dulcinea_app_store_v1`) y `LocalStorageAdapter` (claves `dulcecosto_*`).

## Decisión
El adaptador local reusa las claves `dulcecosto_*`. Al iniciar, si las claves legado están vacías y existe `dulcinea_app_store_v1`, se migra ese contenido a las claves `dulcecosto_*` una sola vez. Nunca se borra `dulcinea_app_store_v1` automáticamente (migración con consentimiento, ver fase 6).

## Consecuencias
- Los datos existentes del usuario no se pierden al cambiar al adaptador local.
- La cuenta nueva empieza vacía (sin datos de demostración, salvo acción explícita).
