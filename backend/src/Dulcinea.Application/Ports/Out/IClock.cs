namespace Dulcinea.Application.Ports.Out;

public interface IClock
{
    DateTimeOffset UtcNow { get; }
    DateOnly Today { get; }
}
