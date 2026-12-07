# Dulcinea 🍰

**Dulcinea** es una aplicación integral para la gestión, costeo de recetas, control de lotes de producción y facturación para negocios de repostería y pastelería artesanal.

---

## 🚀 Tecnologías

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Motion, Recharts.
- **Arquitectura:** Arquitectura hexagonal (puertos y adaptadores) sobre el núcleo de negocio. El dominio y los casos de uso son puros (sin React, Zustand, Zod ni `localStorage`); la infraestructura (localStorage o HTTP a ASP.NET Core) vive en adaptadores intercambiables mediante `VITE_DATA_SOURCE`.
- **CI/CD & Cloud:** GitHub Actions, Azure App Service (Linux, Node runtime con PM2), GitHub Pages.

---

## 📦 Scripts Disponibles

- `npm run dev`: Inicia el servidor de desarrollo en local (`localhost:3000`).
- `npm run build`: Compila la aplicación en `dist/` para producción.
- `npm run preview`: Sirve la carpeta `dist/` en local para pruebas previas al despliegue.
- `npm run lint`: Valida tipos de TypeScript con `tsc --noEmit`.
- `npm run test`: Ejecuta la suite de pruebas unitarias con Vitest.

## 🏗️ Arquitectura Hexagonal

El núcleo de negocio es puro y no conoce ni a React ni a la infraestructura:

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

Reglas de dependencia:
1. `domain` no importa de `application`, `adapters`, React, Zustand, Zod ni APIs del navegador.
2. `application` importa solo `domain` y sus puertos.
3. Los adaptadores no importan entre sí; solo `app/composition.ts` conoce implementaciones concretas.
4. Los componentes React llaman a casos de uso (vía hooks), nunca a repositorios.

Cambiar `VITE_DATA_SOURCE` de `local` a `http` no requiere tocar ni un componente ni un caso de uso.

---

## ☁️ Despliegue en Azure App Service

El flujo de despliegue continuo está inspirado en la arquitectura de [nuz777/NuzNotes](https://github.com/nuz777/NuzNotes):

1. **Workflow de GitHub Actions:** [`.github/workflows/main_dulcinea-app.yml`](.github/workflows/main_dulcinea-app.yml).
2. **Configuración de inicio en Azure:**
   ```bash
   pm2 serve /home/site/wwwroot --no-daemon --spa
   ```
3. **Guía completa paso a paso:** Consulta [`DEPLOY.md`](DEPLOY.md) para detalles sobre credenciales SCM, secretos en GitHub y resolución de problemas comunes.
