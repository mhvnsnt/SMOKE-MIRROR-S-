# bootstrap-unreal-runner.ps1
#
# SUPERSEDED by setup-runner.ps1 in this directory, which detects installed
# engine versions, checks prerequisites, prompts for the token instead of
# requiring it inline, and verifies the result. Kept for reference.
#
# DESCRIPTION:
# This script configures a dedicated GitHub Actions runner on a Windows machine
# specifically for building Unreal Engine projects.
#
# REQUIREMENTS:
# 1. Run this PowerShell script as Administrator on the physical machine where UE5 is installed.
# 2. Provide the repository URL and a runner registration token (obtained from GitHub Settings -> Actions -> Runners).

param (
    [Parameter(Mandatory=$true)][string]$RepositoryUrl,
    [Parameter(Mandatory=$true)][string]$RunnerToken,
    # D2: the engine is PINNED at 5.3. Lyra.uproject declares EngineAssociation 5.3.
    # Building with 5.4 against a 5.3 project is a version mismatch, not an upgrade.
    [string]$UnrealEngineRoot = "C:\Program Files\Epic Games\UE_5.3",
    [string]$RunnerName = "Unreal-Local-Builder"
)

Write-Host "Creating dedicated builder directory..."
$RunnerDir = "C:\actions-runner"
if (-not (Test-Path -Path $RunnerDir)) {
    New-Item -ItemType Directory -Path $RunnerDir
}
Set-Location -Path $RunnerDir

Write-Host "Downloading GitHub Actions Runner payload..."
# Note: Ensure URL is updated to the latest runner version as needed.
$RunnerUrl = "https://github.com/actions/runner/releases/download/v2.316.1/actions-runner-win-x64-2.316.1.zip"
Invoke-WebRequest -Uri $RunnerUrl -OutFile "actions-runner.zip"

Write-Host "Extracting runner..."
Expand-Archive -Path "actions-runner.zip" -DestinationPath . -Force
Remove-Item "actions-runner.zip"

Write-Host "Setting UNREAL_ENGINE_ROOT environment variable securely for this machine..."
[System.Environment]::SetEnvironmentVariable("UNREAL_ENGINE_ROOT", $UnrealEngineRoot, [System.EnvironmentVariableTarget]::Machine)

Write-Host "Configuring GitHub Actions Runner with tags 'self-hosted', 'unreal'..."
.\config.cmd --url $RepositoryUrl --token $RunnerToken --name $RunnerName --labels "self-hosted,unreal" --runasservice --windowslogonaccount "NT AUTHORITY\NetworkService" --unattended

Write-Host "Starting runner service..."
Start-Service "actions.runner.*"

# Verify rather than assume. A silent failure here is what leaves a job
# queued forever with no signal.
Write-Host ""
Write-Host "=== VERIFICATION ==="

$svc = Get-Service "actions.runner.*" -ErrorAction SilentlyContinue
if ($svc -and $svc.Status -eq "Running") {
    Write-Host "  OK    runner service is Running ($($svc.Name))"
} else {
    Write-Error "  FAIL  runner service is not Running. Status: $($svc.Status)"
}

if (Test-Path $UnrealEngineRoot) {
    Write-Host "  OK    UNREAL_ENGINE_ROOT exists: $UnrealEngineRoot"
} else {
    Write-Error "  FAIL  UNREAL_ENGINE_ROOT does not exist: $UnrealEngineRoot"
    Write-Host "        D2 pins the engine at 5.3. Install UE 5.3 or pass -UnrealEngineRoot."
}

$uat = Join-Path $UnrealEngineRoot "Engine\Build\BatchFiles\RunUAT.bat"
if (Test-Path $uat) { Write-Host "  OK    RunUAT.bat found" }
else { Write-Error "  FAIL  RunUAT.bat missing at $uat" }

if (Get-Command git-lfs -ErrorAction SilentlyContinue) {
    Write-Host "  OK    git-lfs present"
} else {
    Write-Error "  FAIL  git-lfs NOT installed. The checkout will yield pointer files and the cook will fail."
}

Write-Host ""
Write-Host "Bootstrap complete. Labels: self-hosted, unreal"
Write-Host "A queued job matching those labels will be claimed automatically."
Write-Host "Confirm at: $RepositoryUrl/settings/actions/runners"
