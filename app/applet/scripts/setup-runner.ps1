# setup-runner.ps1 — one-time Unreal runner setup.
#
# Designed to be run from a PHONE via remote desktop. One operation. Paste the
# token when prompted. Everything else is detected, validated and started
# automatically (D13).
#
# ── IF YOU HAVE THE REPO ON THIS MACHINE ────────────────────────────────────
#   Run PowerShell as Administrator, then:  .\setup-runner.ps1
#
# ── IF YOU DO NOT (private repo, nothing cloned) ────────────────────────────
# Paste this ONE block into an Administrator PowerShell. It needs no repo
# access — it fetches this script using the same token you are already
# collecting, then runs it.
#
#   $t = Read-Host 'runner token'
#   $p = Read-Host 'github PAT (repo scope)'
#   $h = @{ Authorization = "Bearer $p"; Accept = 'application/vnd.github.raw' }
#   $u = 'https://api.github.com/repos/mhvnsnt/SMOKE-MIRROR-S-/contents/app/applet/scripts/setup-runner.ps1'
#   iwr $u -Headers $h -OutFile "$env:TEMP\setup-runner.ps1"
#   & "$env:TEMP\setup-runner.ps1" -Token $t
#
# Both paths end in the same place: engine detected, toolchain validated,
# runner registered with labels self-hosted + unreal, service started and
# verified.
#
# The token comes from:
#   github.com/mhvnsnt/SMOKE-MIRROR-S- > Settings > Actions > Runners
#   > New self-hosted runner > Windows  (the --token value)

param(
    [string]$Token,
    [string]$RepositoryUrl = "https://github.com/mhvnsnt/SMOKE-MIRROR-S-",
    [string]$UnrealEngineRoot,
    [string]$RunnerName = "Unreal-Local-Builder",
    [string]$RunnerVersion = "2.316.1"
)

$ErrorActionPreference = "Stop"

function Say($m) { Write-Host $m -ForegroundColor Cyan }
function Good($m) { Write-Host "  OK    $m" -ForegroundColor Green }
function Bad($m)  { Write-Host "  FAIL  $m" -ForegroundColor Red }
function Warn($m) { Write-Host "  WARN  $m" -ForegroundColor Yellow }

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
        ).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Bad "Run PowerShell as Administrator."
    exit 1
}

# ── Detect installed Unreal Engine versions ─────────────────────────────────
Say "`nDetecting Unreal Engine installations..."
$engines = @()
foreach ($root in @("C:\Program Files\Epic Games", "D:\Program Files\Epic Games", "C:\Epic Games", "D:\Epic Games")) {
    if (Test-Path $root) {
        Get-ChildItem $root -Directory -Filter "UE_*" -ErrorAction SilentlyContinue | ForEach-Object {
            if (Test-Path (Join-Path $_.FullName "Engine\Build\BatchFiles\RunUAT.bat")) {
                $engines += [pscustomobject]@{ Version = $_.Name -replace '^UE_',''; Path = $_.FullName }
            }
        }
    }
}

if ($engines.Count -eq 0) {
    Bad "No Unreal Engine installation found."
    Write-Host "        Looked under Epic Games folders on C: and D:."
    Write-Host "        Pass one explicitly:  .\setup-runner.ps1 -UnrealEngineRoot 'D:\UE_5.3'"
    exit 1
}

foreach ($e in $engines) { Good "found UE $($e.Version)  ->  $($e.Path)" }

# The project declares 5.3 (D2). Prefer it; warn clearly if absent.
if (-not $UnrealEngineRoot) {
    $match = $engines | Where-Object { $_.Version -like "5.3*" } | Select-Object -First 1
    if ($match) {
        $UnrealEngineRoot = $match.Path
        Good "selected UE 5.3 — matches Lyra.uproject EngineAssociation"
    } else {
        $fallback = $engines | Sort-Object Version -Descending | Select-Object -First 1
        $UnrealEngineRoot = $fallback.Path
        Warn "UE 5.3 is NOT installed. The project declares EngineAssociation 5.3."
        Warn "Falling back to UE $($fallback.Version). The build may fail on a version mismatch."
        Warn "Either install UE 5.3, or we change the pin deliberately (D2) — not silently."
    }
}

# ── Prerequisites ───────────────────────────────────────────────────────────
Say "`nChecking prerequisites..."
if (Get-Command git -ErrorAction SilentlyContinue) { Good "git present" } else { Bad "git NOT installed"; exit 1 }
if (Get-Command git-lfs -ErrorAction SilentlyContinue) {
    Good "git-lfs present"
} else {
    Bad "git-lfs NOT installed. Content is stored in LFS; without it the checkout"
    Write-Host "        yields pointer files and the cook fails with confusing asset errors."
    Write-Host "        Install:  winget install GitHub.GitLFS"
    exit 1
}

# ── Token ───────────────────────────────────────────────────────────────────
if (-not $Token) {
    Say "`nPaste the runner registration token."
    Write-Host "  github.com/mhvnsnt/SMOKE-MIRROR-S- > Settings > Actions > Runners"
    Write-Host "  > New self-hosted runner > Windows  (the --token value)"
    $Token = Read-Host "  token"
}
if (-not $Token) { Bad "No token supplied."; exit 1 }

# ── Install ─────────────────────────────────────────────────────────────────
$RunnerDir = "C:\actions-runner"
Say "`nInstalling runner to $RunnerDir ..."
if (-not (Test-Path $RunnerDir)) { New-Item -ItemType Directory -Path $RunnerDir | Out-Null }
Set-Location $RunnerDir

if (-not (Test-Path ".\config.cmd")) {
    $zip = "actions-runner.zip"
    $url = "https://github.com/actions/runner/releases/download/v$RunnerVersion/actions-runner-win-x64-$RunnerVersion.zip"
    Write-Host "  downloading $url"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $url -OutFile $zip
    Expand-Archive -Path $zip -DestinationPath . -Force
    Remove-Item $zip
    Good "runner extracted"
} else {
    Good "runner already extracted"
}

[Environment]::SetEnvironmentVariable("UNREAL_ENGINE_ROOT", $UnrealEngineRoot, "Machine")
$env:UNREAL_ENGINE_ROOT = $UnrealEngineRoot
Good "UNREAL_ENGINE_ROOT = $UnrealEngineRoot"

Say "`nRegistering with labels: self-hosted, unreal"
.\config.cmd --url $RepositoryUrl --token $Token --name $RunnerName `
    --labels "self-hosted,unreal" --runasservice `
    --windowslogonaccount "NT AUTHORITY\NetworkService" --unattended --replace

Say "`nStarting service..."
Start-Service "actions.runner.*"

# ── Verify. Never just claim success. ───────────────────────────────────────
Say "`n=== VERIFICATION ==="
$svc = Get-Service "actions.runner.*" -ErrorAction SilentlyContinue
if ($svc -and $svc.Status -eq "Running") { Good "service Running ($($svc.Name))" } else { Bad "service not Running: $($svc.Status)"; exit 1 }

$uat = Join-Path $UnrealEngineRoot "Engine\Build\BatchFiles\RunUAT.bat"
if (Test-Path $uat) { Good "RunUAT.bat found" } else { Bad "RunUAT.bat missing at $uat"; exit 1 }

$ndk = $env:NDKROOT; if (-not $ndk) { $ndk = $env:ANDROID_NDK_ROOT }
if ($ndk -and (Test-Path $ndk)) { Good "Android NDK: $ndk" }
else { Warn "Android NDK not found via NDKROOT/ANDROID_NDK_ROOT. If the cook fails on Android, run Epic's SetupAndroid.bat under $UnrealEngineRoot\Engine\Extras\Android" }

Write-Host ""
Say "Done. The queued Android build should claim this runner within ~30s."
Write-Host "  Watch: $RepositoryUrl/actions"
