# Auditoría Dulcinea y Plan Maestro por Bloques (Render + Supabase + UX)

> Documento maestro de seguimiento para llevar **Dulcinea** a producción real en **Render + Supabase**, conectar el frontend a la API `.NET 10` hexagonal y evolucionar la experiencia de uso.
>
> Regla de avance: trabajaremos **bloque por bloque**, marcando cada punto `[x]` conforme quede implementado y verificado.

---

## Diagnóstico inicial (qué falta hoy)

1. **La UI sigue usando `useAppStore` (`Zustand + localStorage`)**: `src/app/App.tsx` todavía no consume `src/app/composition.ts` ni los adaptadores HTTP de `src/adapters/driven/http/`, por lo que `VITE_DATA_SOURCE=http` no afecta a la interfaz.
2. **Reglas duplicadas en 3 sitios**: `CostCalculator`, `StockService`, `SalesService` y `BakerMathService` existen en `src/shared/lib/`, `src/domain/services/` y `backend/src/Dulcinea.Domain/Services/`.
3. **Bloqueadores para Render + Supabase**: faltan `MigrateAsync()` al arrancar, fallo rápido sin cadena de conexión en Producción, `UseForwardedHeaders()` detrás del proxy HTTPS de Render, soporte `PORT`, cookie cross-site (`SameSite=None; Secure`), cierre/límite del registro público, `render.yaml` y pantalla de login en el frontend.
4. **Simplicidad y lenguaje de obrador**: simplificar términos técnicos (`Insumos → Ingredientes`, `Lote → Horneada/Tanda`, `Merma → Lo que se perdió`), mejorar legibilidad de la barra lateral (`riel` de 72px estilo YouTube, quitar datos demo/ficticios), Modo Fácil con fotos y nuevas herramientas operativas.

---

## Bloque 1 — Backend listo para Render + Supabase + `render.yaml`

- [x] **1.1 Migraciones automáticas al iniciar (`MigrateAsync`)** en `Program.cs` (`MigrateDatabaseAsync` en `DependencyInjection.cs`) cuando la BD es relacional (para inicializar Supabase vacío al desplegar).
- [x] **1.2 Cadena de conexión fail-fast**: en `DependencyInjection.cs`, fallar inmediatamente en no-Development (`!isDevelopment`) si falta `ConnectionStrings__DefaultConnection` o conserva `dulcinea_dev` (usar Session Pooler IPv4 de Supabase: puerto `5432`, usuario `postgres.[PROJECT-REF]`).
- [x] **1.3 `UseForwardedHeaders()` + Cookies + CORS configurable**:
  - Configurar `ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto` (limpiando `KnownIPNetworks` y `KnownProxies`) antes de CORS/Auth.
  - Soportar `Auth:CrossSiteCookie=true` (`SameSite=None` + `SameAsRequest`, que emite `Secure` detrás del proxy TLS de Render) cuando frontend y backend estén en subdominios distintos de `onrender.com`.
  - Mantener `Cors:AllowedOrigins` configurable por variables (`Cors__AllowedOrigins__0`).
- [x] **1.4 Puerto dinámico `PORT`**: leer `Environment.GetEnvironmentVariable("PORT")` en `Program.cs` (`http://0.0.0.0:{PORT}`) y mantener `/health` como health check de Render.
- [x] **1.5 Registro protegido + Rate Limiting**:
  - Soportar `Auth:AllowOpenRegistration` (cerrado por defecto fuera de Development) y `Auth:RegistrationInviteCode` (validación constante con SHA-256 + `FixedTimeEquals` y HTTP `403` vía `GlobalExceptionHandler`) en `/api/v1/auth/register`.
  - Agregar `AddRateLimiter` (`"auth"`, ventana fija con respuesta `429`) sobre `/api/v1/auth/login` y `/api/v1/auth/register`.
- [x] **1.6 Blueprint `render.yaml`**: Web Service Docker (`backend/Dockerfile`) + Static Site Vite (`VITE_DATA_SOURCE=http`, `VITE_API_BASE_URL` y rewrite SPA `/* -> /index.html`).

---

## Bloque 2 — Acceso (Login) + Conectar UI módulo por módulo (Ventas primero)

- [x] **2.1 Servicio HTTP de Auth en frontend + Pantalla Login / Registro** (`AuthApi`, `useAuthStore`, `RemoteGate`, `AuthScreen` con campo opcional de `inviteCode`, traducción amable de `403`/`429` y aviso de servidor dormido al iniciar).
- [x] **2.2 Conectar `Ventas` a `composition.ts` HTTP**: `useWorkshop()` / `remoteWorkshop.ts` conecta ventas al backend con `Idempotency-Key`, FIFO delegado al servidor, espera de respuesta en `SaleFormModal`, manejo `401`, offline y diálogo contextual *"Solo quedan X. ¿Vendemos X?"* con ajuste al máximo ante `409 INSUFFICIENT_STOCK`.
- [x] **2.3 Conectar resto de módulos**: `useRemoteWorkshop` conecta Ingredientes, Productos, Horneadas, Facturación, Mermas, Perfil y Respaldos; todos los modales (`ProductFormModal`, `IngredientFormModal`, `ProductionBatchModal`, `SaleFormModal`, `InvoiceModal` con `Idempotency-Key` y `LossSimulatorModal`) esperan confirmación y quedan abiertos si falla la API.
- [x] **2.4 Retirar datos demo automáticos ("Mariana Valenzuela") en cuentas reales**: el modo `http` inicia limpio con los datos de la cuenta registrada (`BLANK_BUSINESS` antes de cargar) y el modo `local` queda etiquetado explícitamente como **Modo Demostración** en `SettingsModal`.
- [x] **2.5 Unificar reglas duplicadas (`shared/lib` → `domain/services`) + CI hacia Render**: `CostCalculator`, `BakerMathService`, `SalesService` y `StockService` en `src/shared/lib/` delegan ahora a una sola fuente de verdad en `src/domain/services/`, y el workflow obsoleto de Azure fue reemplazado por `frontend-ci.yml` + `DEPLOY.md` actualizado para Render + Supabase *(el wrapper `useLocalWorkshop` conserva `useAppStore` únicamente para modo demostración local)*.

---

## Bloque 3 — Seguridad en Supabase + Eventos críticos en UI

- [x] **3.1 Supabase Security Checklist (código + guía)**: agregada migración EF Core `20261208050000_HardenSupabaseRls` (activa `ROW LEVEL SECURITY` en todas las tablas de `public` y revoca privilegios a `anon`/`authenticated` si existen) + guía [DEPLOY-RENDER-SUPABASE.md](./DEPLOY-RENDER-SUPABASE.md) *(al crear el proyecto en Supabase, confirmar `public` fuera de Data API y revisar Security Advisor)*.
- [x] **3.2 Manejo de eventos críticos en UI**:
  - Stock bajo en `DashboardPage` (*"Te queda poco X. ¿Se lo pedimos a tu proveedor?"*) con botón directo **"Pedir por WhatsApp"** (`whatsappOrders.ts` compartido con `InventoryPage`).
  - Aviso cuando el precio de venta queda por debajo del costo en `ProductFormModal` y en `SaleFormModal`.
  - Confirmación + toast **"Deshacer" (10 s)** en eliminaciones reversibles de productos, insumos, lotes, ventas y mermas (`App.tsx`).
  - Aviso en `DashboardPage` para facturas `Emitida` con `>= 3` días o vencidas y acceso directo a Facturación.
  - Cola local offline (`offlineSalesQueue.ts` + `useOfflineSalesQueue.ts`) aislada por negocio para ventas sin internet en modo `http`, con sincronización automática al evento `online` y botón **"Reintentar ahora"**.

---

## Bloque 4 — Barra lateral estilo YouTube, Lenguaje Simple y Modo Fácil

- [x] **4.1 Barra lateral mejorada** (`Sidebar.tsx`, `Header.tsx`, `App.tsx`):
  - Fuente subida a `15 px`, íconos `22 px`, alto mínimo `48 px`.
  - Modo riel colapsado (`72 px`) con ícono `22 px` + etiqueta corta debajo (`Ctrl+B`).
  - Retirados datos inventados (`CA`, contador `14` fijo, insignia fija `En horno`, `Camila`, `v1.4` y avatar externo de Google) y conectado el botón real de cerrar sesión (`/api/v1/auth/logout`).
  - Arreglo `navItems` unificado entre escritorio expandido, riel `72 px`, cajón móvil y barra inferior.
  - Bloque *"Lo que más vendo"* con foto (`computeTopSellingProducts`) para abrir venta en 1 toque.
- [x] **4.2 Lenguaje simple de obrador**: actualizadas etiquetas de navegación, `Header`, `DashboardPage`, `InventoryPage`, `ProductList`, `ProductFormModal` y `ProductionList` (*Recetas, Ingredientes, Horneadas, Cuánto tengo, ¿Cuántas salen?, Agrandar/Ajustar receta*).
- [x] **4.3 Modo Fácil + PIN de dueña + Lectura en voz (`speechSynthesis`)**:
  - [EasyModeView.tsx](../../src/features/easy-mode/EasyModeView.tsx) con 4 botones grandes (*Vendí algo*, *Horneé*, *Se acabó algo*, *¿Cómo voy hoy?*), flujo `<= 3` toques con fotos y botones `+/−`, botón **"Léemelo"** (`speechSynthesis`).
  - [PinGuardModal.tsx](../../src/features/easy-mode/PinGuardModal.tsx) + [easyModePrefs.ts](../../src/features/easy-mode/easyModePrefs.ts): PIN numérico de 4–6 dígitos para proteger salida a Modo Completo, Ajustes y Respaldos.

---

## Bloque 5 — Nuevas herramientas operativas y limpieza de plantilla

- [x] **5.1 Cierre de caja del día**: [WorkshopToolsModal.tsx](../../src/features/operations/WorkshopToolsModal.tsx) y [operationsUtils.ts](../../src/features/operations/operationsUtils.ts) (totales en efectivo vs transferencia vs tarjeta, cuadre contra efectivo contado y resumen para copiar/WhatsApp).
- [x] **5.2 Encargos con fecha de entrega**: fecha de entrega en `SaleFormModal` (etiqueta `[Entrega: YYYY-MM-DD]` compatible con backend) y calendario interactivo en `WorkshopToolsModal`.
- [x] **5.3 Temporizadores de horno**: múltiples cronómetros simultáneos con presets, persistencia en `localStorage`, barra de progreso y aviso sonoro/visual al terminar.
- [x] **5.4 Catálogo compartible por WhatsApp**: selección de productos, texto formateado para WhatsApp y exportación JSON (`schemaVersion: 1`) lista para storefront **Next.js**.
- [x] **5.5 Fecha de vencimiento de ingredientes**: campo `expirationDate` / `[Vence: YYYY-MM-DD]` en `IngredientFormModal`, insignias en `InventoryPage` y alerta temprana (`<= 7 días` / vencido) en `DashboardPage`.
- [x] **5.6 Limpieza de plantilla**: `package.json` renombrado a `dulcinea-web`, y actualizados `README.md`, `vite.config.ts` y `.env.example` sin referencias obsoletas a Azure/Motion/AI Studio.
