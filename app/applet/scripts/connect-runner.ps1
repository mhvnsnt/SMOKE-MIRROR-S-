# Smoke & Mirrors — connect this machine as the Unreal build runner.
#
# Fully self-contained: needs NO repository access, no PAT, no clone. Works
# whether SMOKE-MIRROR-S- is public or private. Paste the whole thing into an
# Administrator PowerShell and answer the one prompt.
#
# Wrapped in a function so a failure returns cleanly instead of closing the
# window or half-running the rest of the block.

function Connect-SMRunner {
  $ErrorActionPreference = 'Stop'
  function OK($m){ Write-Host "  OK    $m" -ForegroundColor Green }
  function NO($m){ Write-Host "  FAIL  $m" -ForegroundColor Red }
  function WN($m){ Write-Host "  WARN  $m" -ForegroundColor Yellow }
  function HD($m){ Write-Host "`n$m" -ForegroundColor Cyan }

  if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
      ).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    NO 'Not running as Administrator. Close this, reopen PowerShell as Admin, paste again.'; return
  }

  HD 'Finding Unreal Engine...'
  $eng = @()
  foreach ($r in @("C:\Program Files\Epic Games","D:\Program Files\Epic Games","C:\Epic Games","D:\Epic Games")) {
    if (Test-Path $r) {
      foreach ($d in @(Get-ChildItem $r -Directory -Filter 'UE_*' -ErrorAction SilentlyContinue)) {
        if (Test-Path (Join-Path $d.FullName 'Engine\Build\BatchFiles\RunUAT.bat')) {
          $eng += [pscustomobject]@{ V = ($d.Name -replace '^UE_',''); P = $d.FullName }
        }
      }
    }
  }
  if ($eng.Count -eq 0) { NO 'No Unreal Engine found under Epic Games on C: or D:. Send Claude this line.'; return }
  foreach ($e in $eng) { OK "found UE $($e.V)  ->  $($e.P)" }

  $sel = $eng | Where-Object { $_.V -like '5.3*' } | Select-Object -First 1
  if ($sel) {
    OK 'using UE 5.3 — matches the project'
  } else {
    $sel = $eng | Sort-Object V -Descending | Select-Object -First 1
    WN "UE 5.3 is NOT installed. This project is built against 5.3."
    WN "Falling back to UE $($sel.V). The build will likely fail on a version mismatch."
    WN "Send Claude these three lines before running the build."
  }
  $UE = $sel.P

  HD 'Checking tools...'
  if (Get-Command git -ErrorAction SilentlyContinue) { OK 'git' } else { NO 'git is not installed.'; return }
  if (Get-Command git-lfs -ErrorAction SilentlyContinue) { OK 'git-lfs' }
  else { NO 'git-lfs is not installed. Run:  winget install GitHub.GitLFS   then paste this again.'; return }

  $tok = Read-Host "`nPaste the GitHub runner token"
  if (-not $tok) { NO 'No token entered.'; return }

  $dir = 'C:\actions-runner'
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
  Set-Location $dir

  if (-not (Test-Path .\config.cmd)) {
    HD 'Downloading the runner...'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $v = '2.316.1'
    Invoke-WebRequest "https://github.com/actions/runner/releases/download/v$v/actions-runner-win-x64-$v.zip" `
      -OutFile 'r.zip' -UseBasicParsing
    Expand-Archive 'r.zip' . -Force
    Remove-Item 'r.zip'
    OK 'runner downloaded'
  } else { OK 'runner already present' }

  [Environment]::SetEnvironmentVariable('UNREAL_ENGINE_ROOT', $UE, 'Machine')
  $env:UNREAL_ENGINE_ROOT = $UE
  OK "UNREAL_ENGINE_ROOT = $UE"

  HD 'Registering with GitHub...'
  .\config.cmd --url 'https://github.com/mhvnsnt/SMOKE-MIRROR-S-' --token $tok `
    --name 'Unreal-Local-Builder' --labels 'self-hosted,unreal' --runasservice `
    --windowslogonaccount 'NT AUTHORITY\NetworkService' --unattended --replace
  Start-Service actions.runner.*

  HD '=== CHECK ==='
  $s = @(Get-Service actions.runner.* -ErrorAction SilentlyContinue) | Select-Object -First 1
  if ($s -and $s.Status -eq 'Running') { OK "service running ($($s.Name))" }
  else { NO "service not running: $($s.Status). Send Claude this line."; return }
  if (Test-Path (Join-Path $UE 'Engine\Build\BatchFiles\RunUAT.bat')) { OK 'RunUAT.bat found' }
  else { NO 'RunUAT.bat missing. Send Claude this line.'; return }

  Write-Host "`nDone. The waiting build should start on its own within 30 seconds." -ForegroundColor Green
}
Connect-SMRunner
