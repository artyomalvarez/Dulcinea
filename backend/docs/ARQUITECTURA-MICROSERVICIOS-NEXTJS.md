# Guía de Evolución: Storefront Next.js y Microservicios en Dulcinea

> Documento de arquitectura para escalar **Dulcinea** desde el **Monolito Modular Hexagonal (.NET 10)** actual hacia una arquitectura distribuida con **Next.js** y microservicios desacoplados, sin caer en sobreingeniería temprana.

---

## 1. Aclaración clave: ¿Next.js es un microservicio?

Técnicamente, **Next.js no es un microservicio de dominio**: es un **Storefront / Aplicación Web SSR (con capacidades de BFF — *Backend for Frontend*)** o un **Microfrontend** orientado a clientes finales.

- **Dónde brilla Next.js:** tienda online pública, catálogo indexable en Google (SEO), páginas de productos con vista previa rica para WhatsApp/Instagram (OpenGraph), carrito y checkout público.
- **Dónde sigue mandando .NET 10 (y futuros microservicios):** reglas transaccionales, stock FIFO, precios autoritativos, facturación DIAN, aislamiento multi-tenant y consistencia de datos.

En una arquitectura sana, **Next.js nunca accede directo a la base de datos de inventario ni calcula precios finales**: consulta las APIs del backend y envía órdenes hacia los endpoints del dominio.

---

## 2. Arquitectura objetivo (Diagrama)

```mermaid
flowchart LR
  ClienteWeb["Clientes Web (SEO / Tienda)"] --> NextStore["Storefront Público (Next.js App Router)"]
  ObradorWeb["Pastelera / Admin (React + Vite SPA)"] --> Gateway["API Gateway / YARP (.NET)"]
  NextStore -->|"HTTPS + BFF"| Gateway

  Gateway --> CoreApi["Catalogo e Inventario (.NET 10)"]
  Gateway --> SalesApi["Pedidos y Ventas (.NET 10)"]
  Gateway --> AuthSvc["Identidad y Sesiones (.NET Identity)"]

  SalesApi -->|"Eventos / Outbox"| Broker["Bus de Eventos (RabbitMQ / Azure Service Bus)"]
  Broker --> BillingSvc["Facturación y DIAN (.NET 10 Worker)"]
  Broker --> NotifySvc["Notificaciones WhatsApp y Email (Node.js o .NET)"]
  Broker --> AnalyticsSvc["Reportes y Predicción (Python / Worker)"]

  CoreApi --> DbCore[("PostgreSQL: Catalogo y Stock")]
  SalesApi --> DbSales[("PostgreSQL: Ventas y Pedidos")]
  BillingSvc --> DbBilling[("PostgreSQL: Facturas y DIAN")]
```

---

## 3. Catálogo de servicios propuestos

| Servicio | Tecnología recomendada | Responsabilidad principal | Base de datos / Estado |
|---|---|---|---|
| **Storefront Público** | **Next.js (TypeScript)** | Landing, catálogo SEO, carrito público, estado de pedido | Sin BD propia (caché HTTP + BFF) |
| **Panel del Obrador** | **React + Vite (actual)** | Gestión interna: recetas, costos, producción, mermas, finanzas | Consume API vía `VITE_DATA_SOURCE=http` |
| **API Gateway** | **YARP (.NET)** o Nginx | Punto único de entrada, enrutamiento, rate limiting, CORS y TLS | Stateless |
| **Catálogo e Inventario** | **.NET 10 (Hexagonal)** | Insumos, recetas, costeo, lotes FIFO, movimientos inmutables | PostgreSQL (`catalog_inventory_db`) |
| **Pedidos y Ventas** | **.NET 10 (Hexagonal)** | Pedidos online, ventas mostrador, idempotencia y reserva de stock | PostgreSQL (`sales_orders_db`) |
| **Facturación y DIAN** | **.NET 10 (API + Worker)** | Numeración consecutiva, PDF, envío asíncrono con reintentos a DIAN | PostgreSQL (`billing_db`) |
| **Notificaciones** | **Node.js / Express** o **.NET Worker** | Envío de confirmaciones por WhatsApp/Email y alertas de stock bajo | Sin estado crítico (cola de mensajes) |
| **Analítica / IA (futuro)** | **Python (FastAPI / Worker)** | Proyección de demanda, sugerencia de compras y rentabilidad avanzada | Lectura de réplica o eventos analíticos |

---

## 4. Cómo llegar paso a paso sin romper lo que ya funciona

Tu solución actual (`backend/Dulcinea.sln`) ya está separada por **Puertos (`Ports/In`, `Ports/Out`) y Adaptadores**, lo cual permite extraer piezas de forma gradual:

### Etapa A — Agregar el Storefront Next.js consumiendo tu API .NET actual
*(Sin dividir aún el backend en microservicios).*
1. Crear una carpeta `storefront/` (o repositorio aparte) con **Next.js**.
2. Exponer en `Dulcinea.Api` un controlador público de solo lectura y pedidos:
   - `GET /api/v1/public/catalog` (productos visibles, precio de venta, disponibilidad).
   - `POST /api/v1/public/orders` (crea pedido con `Idempotency-Key`, validando precio y stock en `.NET`).
3. Usar **Server Components** en Next.js para renderizar el catálogo con SSR/ISR (`revalidate`) y SEO limpio.

### Etapa B — Introducir un API Gateway (YARP en .NET)
Cuando tengas más de un backend o quieras ocultar rutas internas:
1. Poner un proyecto pequeño `Dulcinea.Gateway` con **YARP (Yet Another Reverse Proxy)**.
2. Centralizar ahí CORS, rate limiting, compresión y enrutamiento:
   - `/api/v1/public/*` y `/api/v1/catalog/*` → servicio correspondiente.
   - Tanto el **Panel Vite** como **Next.js** hablan con un solo dominio/puerto.

### Etapa C — Extraer primero los procesos asíncronos (Workers)
Antes de partir el CRUD principal, extrae lo que tarda tiempo o puede fallar externamente:
1. **Facturación DIAN Worker:** cuando se emite una factura, guardar un evento en tabla **Outbox** dentro de la misma transacción PostgreSQL y procesarlo en segundo plano con reintentos exponenciales ante caídas de la DIAN.
2. **Notificaciones Service (Node.js o .NET):** escucha eventos `OrderCreated`, `LowStockDetected`, `InvoiceAccepted` y envía WhatsApp/correos sin frenar la respuesta HTTP de una venta.

### Etapa D — Separación por límites de dominio (solo si el tráfico o equipo lo exige)
1. Mover `Sales` o `Billing` a su propio servicio con su propia base PostgreSQL.
2. En **Arquitectura Hexagonal**, el cambio ocurre solo en `Infrastructure`: reemplazas el repositorio directo en memoria/EF por un adaptador HTTP tipado o evento de dominio en `Ports/Out`, sin tocar `Domain` ni `Application`.

---

## 5. Reglas de oro para evitar pesadillas en microservicios

1. **Nunca compartas tablas escribiendo desde dos servicios distintos:** cada microservicio es dueño exclusivo de sus tablas. Si otro necesita datos, los pide por API o los replica escuchando eventos.
2. **Usa el patrón *Transactional Outbox*:** nunca hagas *"guardar en PostgreSQL + publicar en RabbitMQ"* sin Outbox, o tendrás ventas guardadas sin factura/notificación cuando falle la red.
3. **Idempotencia obligatoria entre servicios:** reutiliza el mismo patrón de `Idempotency-Key` entre `Next.js → Gateway → Ventas → Facturación`.
4. **Correlation-Id en todas las trazas:** propaga un header `X-Correlation-Id` desde Next.js / Vite hasta cada microservicio para depurar peticiones distribuidas en logs.
5. **Contratos versionados con OpenAPI / Scalar:** genera clientes TypeScript automáticamente desde `/openapi/v1.json` para que Next.js y Vite nunca se desincronicen de `.NET`.
6. **Mantén las pruebas de contrato y E2E:** cada servicio nuevo debe mantener sus pruebas `Domain.Tests`, `Application.Tests` (Moq) y `Api.Tests` (Testcontainers) antes de conectar el siguiente.
