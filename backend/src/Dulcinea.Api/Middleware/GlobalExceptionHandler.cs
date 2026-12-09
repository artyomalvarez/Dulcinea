using Dulcinea.Domain.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Middleware;

/// <summary>
/// Mapea excepciones del dominio hacia ProblemDetails (RFC 7807) sin filtrar detalles internos.
/// Establece tanto ProblemDetails.Type como Extensions["code"] para compatibilidad con HttpClient.ts.
/// </summary>
public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var (statusCode, title, code) = exception switch
        {
            NotFoundException => (StatusCodes.Status404NotFound, "Recurso no encontrado", "NOT_FOUND"),
            InsufficientStockException => (StatusCodes.Status409Conflict, "Stock insuficiente", "INSUFFICIENT_STOCK"),
            DuplicateException => (StatusCodes.Status409Conflict, "Registro duplicado", "DUPLICATE"),
            ConcurrencyException => (StatusCodes.Status409Conflict, "Conflicto de concurrencia", "CONCURRENCY"),
            InvalidUnitConversionException => (StatusCodes.Status400BadRequest, "Conversión de unidad incompatible", "INVALID_UNIT_CONVERSION"),
            InvalidInputException => (StatusCodes.Status400BadRequest, "Entrada inválida", "INVALID_INPUT"),
            BusinessRuleException { Code: "UNAUTHENTICATED" or "INVALID_CREDENTIALS" } rule =>
                (StatusCodes.Status401Unauthorized, "Autenticación requerida", rule.Code),
            BusinessRuleException { Code: "REGISTRATION_DISABLED" or "INVALID_INVITE_CODE" } rule =>
                (StatusCodes.Status403Forbidden, "Registro restringido", rule.Code),
            BusinessRuleException { Code: "ACCOUNT_LOCKED" } rule =>
                (StatusCodes.Status423Locked, "Cuenta bloqueada", rule.Code),
            BusinessRuleException rule =>
                (StatusCodes.Status422UnprocessableEntity, "Regla de negocio incumplida", rule.Code),
            DomainException domain => (StatusCodes.Status400BadRequest, "Error de dominio", domain.Code),
            _ => (StatusCodes.Status500InternalServerError, "Error interno del servidor", "INTERNAL_ERROR")
        };

        if (statusCode >= StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Unhandled exception on {Method} {Path}", httpContext.Request.Method, httpContext.Request.Path);
        }

        var problem = new ProblemDetails
        {
            Type = code,
            Status = statusCode,
            Title = title,
            Detail = statusCode >= StatusCodes.Status500InternalServerError
                ? "Ocurrió un error inesperado al procesar la solicitud."
                : exception.Message,
            Instance = httpContext.Request.Path
        };
        problem.Extensions["code"] = code;

        httpContext.Response.StatusCode = statusCode;
        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);
        return true;
    }
}
