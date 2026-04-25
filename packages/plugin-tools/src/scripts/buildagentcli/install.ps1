$ErrorActionPreference = "Stop"

$BaseInstallDir = "$env:USERPROFILE\.buildagentcli"

function Check-Git {
    try {
        git --version 2>$null | Out-Null
        return $LASTEXITCODE -eq 0
    } catch {
        return $false
    }
}

function Install-GitIfNeeded {
    if (Check-Git) {
        Write-Host "[INFO] git already installed." -ForegroundColor Green
        return
    }

    Write-Host "[WARN] git not found. Installing Git for Windows..." -ForegroundColor Yellow

    $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
    $gitInstallScript = Join-Path $scriptDir "git\install.ps1"

    if (Test-Path $gitInstallScript) {
        powershell -ExecutionPolicy Bypass -File $gitInstallScript
    } else {
        $response = Invoke-WebRequest -Uri "https://github.com/git-for-windows/git/releases/latest" -MaximumRedirection 0 -ErrorAction SilentlyContinue
        $latestTag = if ($response.Headers.Location) { $response.Headers.Location -replace '.*tag/', '' } else { "v2.47.1.windows.1" }
        $version = $latestTag -replace '^v', '' -replace '\.windows\.\d+$', ''
        $downloadUrl = "https://github.com/git-for-windows/git/releases/download/${latestTag}/Git-${version}-64-bit.exe"
        $installerPath = "$env:TEMP\git-install.exe"
        Write-Host "[INFO] Downloading Git for Windows..." -ForegroundColor Green
        Invoke-WebRequest -Uri $downloadUrl -OutFile $installerPath
        Write-Host "[INFO] Installing Git (silent)..." -ForegroundColor Green
        Start-Process $installerPath -ArgumentList "/VERYSILENT", "/NORESTART", "/o:PathOption=CmdTools" -Wait -NoNewWindow
        Remove-Item $installerPath -Force -ErrorAction SilentlyContinue
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
    }

    if (-not (Check-Git)) {
        Write-Host "[ERROR] Git installation failed." -ForegroundColor Red
        exit 1
    }
}

function Find-GitBash {
    $candidates = @(
        "${env:ProgramFiles}\Git\bin\bash.exe",
        "${env:ProgramFiles(x86)}\Git\bin\bash.exe",
        "${env:LocalAppData}\Programs\Git\bin\bash.exe",
        "${env:USERPROFILE}\scoop\apps\git\current\bin\bash.exe"
    )
    foreach ($path in $candidates) {
        if (Test-Path $path) {
            return $path
        }
    }
    $bashInPath = Get-Command bash -ErrorAction SilentlyContinue
    if ($bashInPath) {
        return $bashInPath.Source
    }
    return $null
}

# --- Main ---
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  BuildAgentCLI Installer for Windows" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

Install-GitIfNeeded

$gitBash = Find-GitBash
if (-not $gitBash) {
    Write-Host "[ERROR] Cannot find Git Bash. Please ensure Git for Windows is installed." -ForegroundColor Red
    exit 1
}

Write-Host "[INFO] Using Git Bash at: $gitBash" -ForegroundColor Green

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$installSh = Join-Path $scriptDir "install.sh"

if (Test-Path $installSh) {
    Write-Host "[INFO] Launching install.sh via Git Bash..." -ForegroundColor Green
    & $gitBash -c "bash '$($installSh -replace '\\','/')' $argStr"
} else {
    Write-Host "[INFO] install.sh not found alongside install.ps1." -ForegroundColor Yellow
    Write-Host "[INFO] Running in standalone mode (curl | bash)..." -ForegroundColor Yellow
    $baseUrl = if ($env:BUILDAGENTCLI_BASE_URL) { $env:BUILDAGENTCLI_BASE_URL } else { "https://xxx" }
    $installUrl = "$baseUrl/install.sh"
    & $gitBash -c "curl -fsSL '$installUrl' | bash"
}
