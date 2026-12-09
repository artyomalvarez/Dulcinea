# Guía rápida de despliegue seguro en Render + Supabase

> Complemento operativo para [render.yaml](../../render.yaml) y [AUDITORIA-RENDER-SUPABASE-UX.md](./AUDITORIA-RENDER-SUPABASE-UX.md).

## 1. Base de datos en Supabase (IPv4 + Seguridad)

1. Crea un proyecto en Supabase en la región más cercana a Render (`us-east-1` / Oregon según tu servicio Render).
2. Ve a **Connect -> Connection String** y elige **Session pooler** (**puerto `5432`**, usuario `postgres.[PROJECT-REF]`).
   - **Importante:** no uses la cadena *Direct connection* porque resuelve a IPv6 y Render no tiene IPv6 saliente.
3. En **Project Settings -> Data API -> Exposed schemas**:
   - Retira `public` de los esquemas expuestos si no usas PostgREST/Supabase JS desde el navegador.
4. En **Database -> Backups**:
   - Verifica la programación automática y descarga un respaldo periódico.
5. **RLS automático incluido en el código:**
   - Al arrancar la API en Render, `MigrateDatabaseAsync()` ejecuta la migración `HardenSupabaseRls`, que activa `ROW LEVEL SECURITY` en todas las tablas de `public` y revoca privilegios a `anon` y `authenticated` si existen.
   - Después del primer arranque, entra a **Security Advisor** en Supabase y confirma que no queden advertencias de tablas expuestas sin RLS.

## 2. Servicios en Render (`render.yaml`)

1. En Render selecciona **New -> Blueprint** y apunta a este repositorio (`render.yaml`).
2. Completa los secretos marcados `sync: false`:
   - En `dulcinea-api`:
     - `ConnectionStrings__DefaultConnection`: cadena Session Pooler de Supabase (`Host=...pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.<ref>;Password=<clave>;SSL Mode=Require;Trust Server Certificate=true`).
     - `Cors__AllowedOrigins__0`: URL exacta de tu sitio estático en Render (ej. `https://dulcinea-web.onrender.com`, sin `/` final).
     - `Auth__RegistrationInviteCode`: Render lo autogenera (consúltalo en *Environment* para registrar tu cuenta de obrador; nunca compartas este código en público).
   - En `dulcinea-web`:
     - `VITE_API_BASE_URL`: URL pública de `dulcinea-api` (ej. `https://dulcinea-api.onrender.com`, sin `/` final).
3. Tras cambiar `VITE_*`, dispara **Manual Deploy -> Clear build cache & deploy** en `dulcinea-web` (Vite incrusta esas variables en tiempo de compilación).

## 3. Monitoreo y plan gratuito (opcional)

- El plan `free` de Render suspende `dulcinea-api` tras 15 minutos sin tráfico (~30 s al despertar).
- Crea un monitor HTTP cada 5-10 minutos apuntando a `https://<tu-api>.onrender.com/health` (por ejemplo con UptimeRobot) para recibir alertas si cae y mantener el servicio despierto en horario de atención.
