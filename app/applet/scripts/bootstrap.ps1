# SUPERSEDED by connect-runner.ps1 in this directory, which is fully
# self-contained and needs no repository access. The raw-URL fetch below
# only worked while the repository was public.
#
# bootstrap.ps1 — fetch and run setup-runner.ps1.
#
# Survives the repository being public or private without the user having to
# know which it is (D13). Public path needs no credentials; private path
# prompts for a PAT only when the public fetch actually fails.
#
#   iwr -useb https://raw.githubusercontent.com/mhvnsnt/SMOKE-MIRROR-S-/main/app/applet/scripts/bootstrap.ps1 | iex

$ErrorActionPreference = "Stop"
$repo   = "mhvnsnt/SMOKE-MIRROR-S-"
$script = "app/applet/scripts/setup-runner.ps1"
$dest   = Join-Path $env:TEMP "setup-runner.ps1"

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$got = $false
try {
    Invoke-WebRequest "https://raw.githubusercontent.com/$repo/main/$script" -UseBasicParsing -OutFile $dest
    Write-Host "  fetched (public)" -ForegroundColor Green
    $got = $true
} catch {
    Write-Host "  repository is private — a GitHub PAT with 'repo' scope is needed to fetch the setup script." -ForegroundColor Yellow
    $pat = Read-Host "  github PAT"
    if ($pat) {
        $h = @{ Authorization = "Bearer $pat"; Accept = "application/vnd.github.raw" }
        Invoke-WebRequest "https://api.github.com/repos/$repo/contents/$script" -Headers $h -UseBasicParsing -OutFile $dest
        Write-Host "  fetched (authenticated)" -ForegroundColor Green
        $got = $true
    }
}

if (-not $got) { Write-Host "  could not fetch setup-runner.ps1" -ForegroundColor Red; exit 1 }
& $dest
