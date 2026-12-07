using Dulcinea.Api.Dtos;
using Dulcinea.Application.Ports.In;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Dulcinea.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/backup")]
public sealed class BackupController(IBackupImportUseCase backupUseCase) : ControllerBase
{
    [HttpGet("export")]
    public async Task<IActionResult> Export(CancellationToken ct)
    {
        var json = await backupUseCase.ExportAsync(ct);
        return Content(json, "application/json");
    }

    [HttpPost("validate")]
    public async Task<ActionResult<ImportBackupResponse>> Validate(
        [FromBody] ImportBackupRequest request,
        CancellationToken ct)
    {
        var summary = await backupUseCase.ImportAsync(
            new ImportBackupCommand(request.RawJson, DryRun: true, request.AllowMerge),
            ct);
        return Ok(Map(summary));
    }

    [HttpPost("import")]
    public async Task<ActionResult<ImportBackupResponse>> Import(
        [FromBody] ImportBackupRequest request,
        CancellationToken ct)
    {
        var summary = await backupUseCase.ImportAsync(
            new ImportBackupCommand(request.RawJson, request.DryRun, request.AllowMerge),
            ct);
        return summary.Success ? Ok(Map(summary)) : BadRequest(Map(summary));
    }

    private static ImportBackupResponse Map(BackupImportSummary s) =>
        new(
            s.DryRun,
            s.Success,
            s.BusinessImported,
            s.IngredientsImported,
            s.ProductsImported,
            s.BatchesImported,
            s.SalesImported,
            s.InvoicesImported,
            s.WastesImported,
            s.Errors,
            s.Warnings);
}
