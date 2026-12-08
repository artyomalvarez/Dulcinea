# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/) y este proyecto se adhiere a la política de documentación técnica continua.

## [Sin publicar] — Conexión de la interfaz con el backend (bloqueador 1)

### Agregado
- **Modo servidor** (`VITE_DATA_SOURCE=http`): la interfaz ahora lee y escribe en la API en lugar del
  localStorage. Punto único de acceso: `useWorkshop()` (`adapters/driving/react/workshop`).
- **Inicio de sesión y registro** (`adapters/driving/react/auth`): pantalla de acceso con letra grande y
  frases simples; la sesión vive en una cookie HttpOnly. Un 401 en cualquier momento devuelve al acceso.
- **Puerta de carga** (`RemoteGate`): en modo servidor exige sesión y carga los datos antes de mostrar la app.
- **Mensajes de error en palabras simples** (`describeError`): sin códigos técnicos para la persona usuaria.
- Backend: `Database:MigrateOnStartup` aplica migraciones al arrancar (apagado por defecto);
  CORS de desarrollo incluye `http://localhost:3000` (puerto de `npm run dev`).

### Corregido
- En modo `http`, registrar una venta con los casos de uso del cliente habría **duplicado lotes y
  descontado ingredientes de más**, porque `HttpBatchRepository.save` crea un lote nuevo (POST) en vez de
  actualizar. En modo servidor la API es la autoridad: la UI envía una sola orden y vuelve a leer el estado.
- Los formularios de **venta** y **lote** esperan la respuesta del servidor, se quedan abiertos si falla y
  reutilizan la misma clave de idempotencia en los reintentos (no se duplica si se pierde la respuesta).
- `HttpClient`: distingue "sin conexión" (`NETWORK`), lee el `code` de ProblemDetails y los errores de validación.
- Las categorías antiguas de ingredientes se normalizan al enviarlas al servidor.

### Limitaciones conocidas (modo servidor)
- Las ventas no se editan (se cancelan y se registran de nuevo): el backend no tiene PUT de ventas.
- Las facturas no se borran: "eliminar" las **anula**.
- "Restablecer ejemplos" y "Vaciar datos" no existen (solo modo local).
- Los demás formularios (producto, ingrediente, factura, merma) aún se cierran al guardar aunque falle;
  el error se muestra en un aviso. Pendiente aplicar el mismo patrón que venta y lote.
- Sin cola de envíos pendientes: sin internet, la acción falla con un mensaje claro (no se guarda offline).

## [Unreleased] - 2026-11-10T18:27:30-05:00 (America/Bogota)

### Removed
- **Workflow opcional de GitHub Pages**:
  - Eliminado `.github/workflows/deploy-pages.yml` para enfocar la infraestructura CI/CD exclusivamente en Azure App Service.

### Fixed
- **Resolución de conflicto de dependencias peer en CI (ERESOLVE)**:
  - Actualizado `esbuild` en [`package.json`](package.json) a `^0.28.0` para satisfacer la peer dependency requerida por `vite@8.3.7` (`^0.27.0 || ^0.28.0`).
  - Regenerado [`package-lock.json`](package-lock.json) y verificado con `npm ci` y `npm install` limpios.
  - Añadido archivo [`.npmrc`](.npmrc) con `legacy-peer-deps=true` y flag `--legacy-peer-deps` en los workflows de GitHub Actions para blindar el pipeline ante futuros conflictos de peer dependencies.
  - Ajustado `path: dist` en `.github/workflows/main_dulcinea-app.yml` para desplegar directamente los assets compilados de producción al directorio raíz de Azure App Service.

## [0.1.0] - 2026-11-10T18:09:46-05:00 (America/Bogota)

### Added
- **Estructura CI/CD para Azure App Service**:
  - Implementado workflow `.github/workflows/deploy-azure-appservice.yml` para compilar y desplegar automáticamente en Azure App Service utilizando `azure/webapps-deploy@v3` y perfil de publicación SCM.
  - Implementado workflow alternativo `.github/workflows/deploy-pages.yml` para despliegues estáticos en GitHub Pages.
- **Configuración de servidor y enrutamiento**:
  - Añadido `public/web.config` con soporte de reescritura SPA y definición de tipos MIME para Azure App Service en Windows (IIS).
- **Documentación de Despliegue**:
  - Creado `DEPLOY.md` detallando la configuración del comando de inicio `pm2 serve /home/site/wwwroot --no-daemon --spa`, credenciales SCM y matriz de solución de incidentes basada en la arquitectura de `nuz777/NuzNotes`.
  - Creado `README.md` con descripción general del proyecto, scripts y enlaces de despliegue.

### Changed
- **Configuración Vite (`vite.config.ts`)**:
  - Configurado `base: './'` y `build.outDir: 'dist'` para garantizar la compatibilidad con rutas relativas en cualquier ruta o subdirectorio de Azure y GitHub Pages.
