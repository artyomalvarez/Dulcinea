# Dulcinea 🍰

**Dulcinea** es una aplicación integral para la gestión, costeo de recetas, control de horneadas, inventario, ventas, cierre de caja y facturación para negocios de repostería y pastelería artesanal.

---

## 🚀 Tecnologías

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts, Zustand, Zod.
- **Backend:** .NET 10 Web API, Entity Framework Core, PostgreSQL, ASP.NET Identity (cookies `HttpOnly`), Swagger/Scalar.
- **Arquitectura:** Hexagonal (puertos y adaptadores) tanto en frontend (`src/domain`, `src/application`, `src/adapters`) como en backend (`Dulcinea.Domain`, `Dulcinea.Application`, `Dulcinea.Infrastructure`, `Dulcinea.Api`). Cambia entre modo demostración (`local`) y API real (`http`) con `VITE_DATA_SOURCE`.
- **Despliegue:** Blueprint de Render ([`render.yaml`](render.yaml)) + PostgreSQL en Supabase + CI en GitHub Actions.

---

## 📦 Scripts Disponibles

- `npm run dev`: Inicia el servidor de desarrollo en local (`localhost:3000`).
- `npm run build`: Compila la aplicación en `dist/` para producción.
- `npm run preview`: Sirve la carpeta `dist/` en local para pruebas previas al despliegue.
- `npm run lint`: Valida tipos de TypeScript con `tsc --noEmit`.
- `npm run test`: Ejecuta la suite de pruebas unitarias con Vitest.

---

## 🛠️ Herramientas del Obrador y Modo Fácil

- **Modo Fácil:** pantalla de 4 botones grandes (*Vendí algo*, *Horneé*, *Se acabó algo*, *¿Cómo voy hoy?*), flujos `<= 3` toques con fotos, lectura por voz (`speechSynthesis`) y bloqueo por **PIN de dueña** para Finanzas, Facturas y Ajustes.
- **Herramientas Operativas:** cierre de caja diario (efectivo vs transferencia vs tarjeta), calendario de encargos, múltiples relojes de horno simultáneos, alertas de vencimiento de ingredientes y catálogo compartible por WhatsApp o exportable a JSON para storefront en Next.js.

---

## 🏗️ Arquitectura Hexagonal

```text
src/
  domain/            núcleo puro (entidades, value objects, servicios, errores)
  application/       casos de uso + puertos (in/out)
  adapters/
    driven/          localStorage, HTTP (ASP.NET), en-memoria, sistema
    driving/         React (hooks, componentes) + Zustand (caché de UI)
  app/
    composition.ts   elige el adaptador por VITE_DATA_SOURCE (local|http)
```

---

## ☁️ Despliegue en Render + Supabase

Consulta la guía paso a paso en [`backend/docs/DEPLOY-RENDER-SUPABASE.md`](backend/docs/DEPLOY-RENDER-SUPABASE.md) y el blueprint [`render.yaml`](render.yaml).
