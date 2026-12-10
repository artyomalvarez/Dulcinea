# Guía de Despliegue — Dulcinea (Render + Supabase)

> Render despliega directamente desde GitHub usando el blueprint [`render.yaml`](render.yaml).
> Los workflows en `.github/workflows/` validan compilación, tipos y pruebas antes de publicar.

---

## Arquitectura de producción

- **Frontend estático (`dulcinea-web`):** Vite + React compilado con `VITE_DATA_SOURCE=http` y `VITE_API_BASE_URL` apuntando a la API en Render.
- **Backend API (`dulcinea-api`):** `.NET 10` empaquetado con [`backend/Dockerfile`](backend/Dockerfile), migraciones automáticas (`MigrateDatabaseAsync`) al iniciar, proxy headers habilitados y cookie `HttpOnly` compatible entre dominios (`Auth__CrossSiteCookie=true`).
- **Base de datos:** PostgreSQL en **Supabase** conectado mediante **Session Pooler** (puerto `5432`, IPv4) y migración de seguridad RLS (`HardenSupabaseRls`).

---

## Checklist completo de despliegue y secretos

Consulta el instructivo detallado paso a paso en:

- [`backend/docs/DEPLOY-RENDER-SUPABASE.md`](backend/docs/DEPLOY-RENDER-SUPABASE.md)
- [`backend/docs/AUDITORIA-RENDER-SUPABASE-UX.md`](backend/docs/AUDITORIA-RENDER-SUPABASE-UX.md)
