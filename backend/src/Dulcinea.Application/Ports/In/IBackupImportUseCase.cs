namespace Dulcinea.Application.Ports.In;

public sealed record ImportBackupCommand(
    string RawJson,
    bool DryRun = false,
    bool AllowMerge = false);

public sealed record BackupImportSummary(
    bool DryRun,
    bool Success,
    bool BusinessImported,
    int IngredientsImported,
    int ProductsImported,
    int BatchesImported,
    int SalesImported,
    int InvoicesImported,
    int WastesImported,
    IReadOnlyList<string> Errors,
    IReadOnlyList<string> Warnings);

public interface IBackupImportUseCase
{
    Task<BackupImportSummary> ImportAsync(ImportBackupCommand command, CancellationToken ct = default);
    Task<string> ExportAsync(CancellationToken ct = default);
}
