using System.ComponentModel.DataAnnotations;

namespace Dulcinea.Api.Dtos;

public sealed record ImportBackupRequest(
    [Required] string RawJson,
    bool DryRun = false,
    bool AllowMerge = false);

public sealed record ImportBackupResponse(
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
