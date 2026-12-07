namespace Dulcinea.Api.Controllers;

internal static class ControllerExtensions
{
    public static string? ResolveIdempotencyKey(HttpRequest request, string? bodyKey)
    {
        if (request.Headers.TryGetValue("Idempotency-Key", out var headerValues))
        {
            var header = headerValues.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(header))
                return header.Trim();
        }

        return string.IsNullOrWhiteSpace(bodyKey) ? null : bodyKey.Trim();
    }
}
