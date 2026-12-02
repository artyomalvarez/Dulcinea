# ADR-002: Autenticación y autorización

## Contexto
El frontend aún no tiene login. El backend debe proveer identidad y aislar datos por `BusinessId`, que nunca viene del cliente.

## Decisión
**ASP.NET Identity + autenticación por cookie** (misma origen, sin CORS). `BusinessId` se resuelve del ClaimsPrincipal autenticado (claim `business_id` o del perfil asociado al usuario) y se inyecta en los casos de uso mediante un servicio `ICurrentBusiness`. Se deja preparado el proveedor **Entra External ID** como alternativa futura sin tocar dominio ni aplicación.

## Reglas
- El cliente nunca envía `BusinessId`; el servidor lo obtiene del token/cookie.
- Filtro global de EF Core por `BusinessId` en todas las entidades de negocio.

## Pendiente de confirmar
¿Usamos Identity + cookie ahora y Entra después, o Entra desde el inicio?

usariemos idetiity para la autentificacion 