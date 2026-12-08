# Auditoría del proyecto y guía para integrar el backend

## Resumen ejecutivo

Dulcinea ya tiene un frontend funcional para administrar recetas, inventario, producción, ventas, facturas internas, mermas y métricas. La arquitectura visual y los cálculos principales se ejecutan en el cliente, pero **todavía no existe una integración con un backend**: los datos viven en el navegador y las operaciones de negocio se resuelven en Zustand.

El proyecto sirve como base para conectar un backend, pero no está listo para varios usuarios o dispositivos, ni se debe tratar el navegador como fuente confiable para el inventario, las ventas o la numeración de facturas. El backend debe encargarse de la persistencia, la identidad y las reglas transaccionales.

### Estado actual (post-refactor hexagonal)

Se ha migrado el núcleo a arquitectura hexagonal (puertos y adaptadores). El dominio y los casos de uso son puros (sin React, Zustand, Zod ni `localStorage`); la persistencia (localStorage o HTTP a ASP.NET Core) vive en adaptadores intercambiables mediante `VITE_DATA_SOURCE`.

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

Reglas de dependencia (verificadas por `tsc --noEmit`):
- `domain` no importa de `application`, `adapters`, React, Zustand, Zod ni APIs del navegador.
- `application` importa solo `domain` y sus puertos.
- Los adaptadores no importan entre sí; solo `app/composition.ts` conoce implementaciones concretas.
- Los componentes React llaman a casos de uso (vía hooks), nunca a repositorios.

Cambiar `VITE_DATA_SOURCE` de `local` a `http` no requiere tocar ni un componente ni un caso de uso.

## Alcance y validación

- Se revisó el código presente en el workspace, con foco en arquitectura, persistencia, modelos de datos, operaciones de negocio, pruebas y despliegue.
- No se modificaron los archivos de la aplicación. El workspace ya tenía cambios locales sin confirmar antes de esta auditoría; este documento se agregó sin alterarlos.
- Validaciones ejecutadas:
  - `npm run lint` — correcto (TypeScript).
  - `npm test` — correcto (5 archivos, 19 pruebas).
  - `npm run build` — correcto.
- Esta revisión no sustituye una auditoría de seguridad ni una certificación fiscal.

## Lo que ya existe

- Frontend React 19 + TypeScript + Vite, con módulos de interfaz organizados en entidades, funcionalidades, páginas y widgets.
- Navegación por hash, carga diferida de secciones y manejo global de errores.
- Estado global con Zustand para el perfil del negocio, ingredientes, productos, lotes, ventas, facturas y mermas.
- Persistencia local mediante `zustand/persist` y `localStorage`; también hay un adaptador que puede leer datos de claves locales anteriores.
- Esquemas Zod para validar las estructuras de datos y los respaldos.
- Servicios de dominio para costeo de recetas, conversión de unidades, movimientos de inventario, ventas y analítica.
- Exportación e importación de respaldos JSON y datos iniciales de demostración.
- Un workflow que compila, ejecuta pruebas y despliega archivos estáticos a Azure App Service.

## Hallazgos y faltantes

### Prioridad alta: resolver antes de operar con datos reales

1. **No hay una capa cliente-servidor.** No se encontraron llamadas HTTP ni un cliente API en `src/`. Las altas, ediciones y eliminaciones llaman acciones síncronas del store local. Tampoco hay inicio de sesión, autorización ni aislamiento de datos por usuario o negocio. `localStorage` solo comparte datos dentro del mismo perfil del navegador.
2. **El inventario se modifica en el cliente.** Crear un lote descuenta ingredientes; una venta consume unidades de los lotes; las mermas de insumos reducen las existencias. En el backend estas operaciones deben ejecutarse como transacciones atómicas y rechazar conflictos de stock, sin confiar en los valores enviados por el navegador.
3. **Las reversiones dependen de datos que pueden cambiar.** Al eliminar un lote, el inventario se restaura usando la receta actual del producto, no una copia de la receta utilizada al producirlo. Las ventas tampoco conservan una asignación explícita de unidades a lotes. Guardar copias de los datos usados y movimientos de inventario permitiría reconstruir y auditar cada operación.
4. **No se garantiza que haya stock suficiente al guardar una venta.** La lógica local distribuye la cantidad vendida entre los lotes disponibles, pero conserva la venta aunque el inventario no alcance para cubrir toda la cantidad. El backend debe validar y rechazar la operación completa si no puede satisfacerla, salvo que se acuerde explícitamente permitir ventas pendientes.
5. **La numeración se genera en el cliente.** El perfil del negocio incluye `nextInvoiceNumber` y un prefijo. Con usuarios concurrentes se pueden producir números duplicados; la asignación debe ser única y serializada en el backend.
6. **“Factura” no significa facturación electrónica.** El modelo permite presentar y guardar facturas internas, pero no hay evidencia de integración con una autoridad tributaria, firma, proveedor fiscal ni reglas específicas por país. Definir el alcance legal antes de prometer emisión fiscal.

### Prioridad media: preparar durante la integración

- **Persistencia duplicada o transitoria.** El store usa la clave persistida `dulcinea_app_store_v1`, mientras que `LocalStorageAdapter` conserva claves por entidad y lógica de lectura/respaldo. Acordar una migración explícita de los datos locales antes de reemplazarlo; no borrar datos existentes silenciosamente.
- **Datos iniciales de demostración.** Las constantes `INITIAL_*` incluyen ejemplos y un perfil de negocio precargado. En producción, una cuenta nueva debe recibir datos vacíos o un proceso de configuración controlado, nunca registros de muestra como datos reales.
- **Identificadores generados en la interfaz.** Varios formularios usan `Date.now()` para los IDs. El backend debe generar identificadores únicos; el cliente puede enviar una clave de idempotencia para evitar duplicados al reintentar operaciones.
- **Validación estructural solo en el cliente.** Los esquemas Zod validan estructuras y algunos rangos, pero no sustituyen validaciones del servidor, permisos, relaciones entre entidades ni invariantes del negocio.
- **Faltan estados asíncronos.** Las acciones actuales son síncronas y muestran éxito inmediatamente. Con una API se necesitan estados de carga, error y reintento; confirmar el éxito solo después de recibir la respuesta del servidor.
- **Cobertura de pruebas limitada para un cambio de arquitectura.** Las 19 pruebas actuales son principalmente unitarias y cubren cálculos y reglas locales. Faltan pruebas de componentes con una API simulada, pruebas de integración y escenarios concurrentes/transaccionales del backend.
- **CI no ejecuta `npm run lint`.** El workflow actual instala dependencias, compila y ejecuta pruebas. Agregar validación de tipos al pipeline antes de integrar más módulos.

## Mapa de dominios para el backend

Los contratos actuales están descritos en `src/entities/model/schemas.ts`; los tipos se exportan desde `src/entities/index.ts`.

| Dominio | Datos principales | Operaciones que requieren consistencia |
|---|---|---|
| Negocio | perfil, moneda, impuestos, prefijo | acceso por cuenta/negocio; configuración fiscal y numeración |
| Ingredientes | unidades de compra, costo, existencias, mínimo | actualizar existencias y registrar movimientos |
| Productos | receta, costos directos, rendimiento, precio | conservar versiones o copias de recetas y costos |
| Producción | producto, cantidades, costo, estado | crear lote y consumir ingredientes en una sola transacción |
| Ventas | cliente, partidas, totales, pago | validar stock, asignar lotes y confirmar la venta de forma atómica |
| Facturas | negocio/cliente, partidas, impuestos, estado | número único; vínculo a venta; historial de cambios |
| Mermas | artículo, cantidad, motivo, costo perdido | registrar el movimiento de inventario asociado y su costo |

Los tipos actuales definen `id` como `string`. Las cantidades pueden ser decimales y usar distintas unidades (`g`, `kg`, `ml`, `l`, `pza`, `cda`, `cdta`, `docena`); el backend debe validar conversiones compatibles y mantener una unidad base coherente. Los importes se manejan como números en el cliente: elegir la precisión y moneda en la base de datos, y definir las reglas de redondeo en un solo lugar.

## Contrato API recomendado para acordar

Esta es una propuesta inicial, no una decisión tecnológica. Alinear las rutas, nombres de campos, paginación y formato de errores con el backend antes de implementar los servicios del frontend.

- `GET/PATCH /api/v1/business`
- `GET/POST/PATCH/DELETE /api/v1/ingredients`
- `GET/POST/PATCH/DELETE /api/v1/products`
- `GET/POST/PATCH /api/v1/production-batches`
- `POST /api/v1/sales` y rutas explícitas para cancelación/edición, si se permiten
- `GET/POST/PATCH /api/v1/invoices`
- `GET/POST /api/v1/wastes`
- `GET /api/v1/dashboard` o agregaciones paginadas cuando descargar todas las entidades resulte costoso

Para cada endpoint acordar:

- DTO de entrada y salida, campos de solo lectura y formato de fecha/hora (ISO 8601).
- Autenticación, permisos y aislamiento por negocio. El servidor debe obtener el negocio autorizado de la sesión/token; no confiar en un `businessId` enviado por el cliente.
- Formato de error estable (código, mensaje y errores por campo), códigos HTTP y qué errores son reintentables.
- Paginación, orden y filtros para ventas, facturas, lotes y movimientos.
- Idempotencia para crear ventas, lotes de producción y facturas; control de concurrencia para actualizar stock.
- Reglas para cancelar o editar operaciones confirmadas y conservar su historial.

## Requisitos transaccionales del dominio

- **Producción:** validar la receta y las existencias; guardar una copia de ingredientes, unidades, cantidades y costos; descontar stock y crear el lote en la misma transacción.
- **Venta:** validar cantidades disponibles y precios; asignar unidades a lotes; guardar la venta y los movimientos de salida como una sola operación. Si algo falla, no dejar una venta parcial.
- **Cancelación de venta:** revertir los movimientos originales, no recalcular una asignación a partir del stock actual.
- **Merma:** registrar el evento y el movimiento de inventario relacionado de forma atómica; conservar motivo, costo y responsable.
- **Factura:** generar un número único en el servidor, definir estados permitidos y mantener una relación coherente con la venta. No reutilizar un número tras una anulación si la normativa aplicable lo prohíbe.
- Para facilitar auditorías, preferir un libro inmutable de movimientos (entradas/salidas/ajustes) y un historial de cambios, en vez de editar existencias sin dejar rastro.

## Plan de integración sugerido

1. **Acordar las decisiones pendientes:** proveedor/tecnología del backend, base de datos, autenticación, modelo de usuarios/negocios, países y alcance de facturación, disponibilidad sin conexión y estrategia de migración.
2. **Cerrar el contrato:** publicar OpenAPI o contratos equivalentes basados en las entidades actuales; decidir qué campos calcula el cliente y cuáles el servidor. El servidor debe recalcular importes e inventario sensibles.
3. **Crear una capa HTTP tipada:** centralizar URL base, autenticación, serialización, manejo de errores y cancelación de solicitudes. La URL pública podría configurarse con `VITE_API_BASE_URL`; no poner secretos del backend en variables `VITE_*`.
4. **Desacoplar la interfaz del almacenamiento:** conservar componentes y servicios de cálculo, pero reemplazar gradualmente las acciones locales del store por servicios API asíncronos. El store puede ser caché/estado de interfaz; el servidor debe ser la fuente de verdad.
5. **Conectar un flujo completo a la vez:** catálogo e ingredientes; luego producción/inventario; después ventas; por último facturación e informes. Cada etapa debe incluir carga, errores, reintentos y pruebas.
6. **Migrar respaldos con consentimiento:** ofrecer exportación/importación antes de migrar datos locales, validar el JSON y mostrar un resumen y errores. No importar automáticamente el conjunto de datos de demostración.
7. **Reforzar CI y despliegue:** ejecutar `npm ci`, `npm run lint`, `npm test` y `npm run build`; documentar la configuración del endpoint y mantener los secretos solo en el backend/servicio de despliegue.

## Criterios de aceptación para la integración

- Un usuario autenticado solo puede leer y modificar datos de su negocio, incluso al intentar acceder directamente a IDs de otros usuarios.
- Dos operaciones simultáneas sobre las últimas existencias no pueden venderlas/producirlas dos veces.
- Los fallos o reintentos no crean ventas, lotes ni facturas duplicadas, ni dejan actualizaciones parciales.
- Eliminar/cancelar conserva el historial y revierte exactamente los movimientos originales.
- La importación de respaldos existentes se valida, requiere confirmación y produce un resultado verificable.
- La interfaz nunca informa éxito antes de confirmar la respuesta de la API; los errores de red/validación son comprensibles y recuperables.
- Las pruebas cubren flujos correctos y errores de autorización, validación, conflicto de stock y concurrencia.

## Notas de mantenimiento

- `README.md` y `DEPLOY.md` describen el despliegue actual, pero `DEPLOY.md` contiene enlaces `file://` a una ruta local ajena a este workspace y nombres de workflows que no coinciden en todos los pasos. Revisarlos al actualizar la documentación de despliegue.
- El pipeline de Azure despliega el frontend estático `dist`; que existan dependencias como Express no significa que este repositorio despliegue un servidor backend.

## Regla de entrega (Git)

- Cada vez que se termine un bloque, tarea o entrega de cambios en este repositorio, incluir siempre al final de la respuesta los comandos listos para copiar y pegar con el mensaje de commit adecuado (y **no** ejecutar `git push` salvo que el usuario lo pida explícitamente):

```bash
git status
git add .
git commit -m "<tipo>: <resumen concreto de los cambios>"
git push -u origin prueba-yolo
```
