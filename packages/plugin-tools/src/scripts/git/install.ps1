#Requires -RunAsAdministrator
$ErrorActionPreference = "Stop"

function Check-Git {
    try {
        $version = git --version 2>$null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "[INFO] $version detected." -ForegroundColor Green
            return $true
        }
    } catch {}
    return $false
}

function Install-GitWindows {
    Write-Host "[INFO] Downloading Git for Windows..." -ForegroundColor Green

    $response = Invoke-WebRequest -Uri "https://github.com/git-for-windows/git/releases/latest" -MaximumRedirection 0 -ErrorAction SilentlyContinue
    $latestTag = if ($response.Headers.Location) { $response.Headers.Location -replace '.*tag/', '' } else { "v2.47.1.windows.1" }
    $version = $latestTag -replace '^v', '' -replace '\.windows\.\d+$', ''
    $downloadUrl = "https://github.com/git-for-windows/git/releases/download/${latestTag}/Git-${version}-64-bit.exe"

    $installerPath = "$env:TEMP\git-install.exe"
    Invoke-WebRequest -Uri $downloadUrl -OutFile $installerPath

    Write-Host "[INFO] Installing Git (silent)..." -ForegroundColor Green
    Start-Process $installerPath -ArgumentList "/VERYSILENT", "/NORESTART", "/NOCANCEL", "/SP-", "/CLOSEAPPLICATIONS", "/RESTARTAPPLICATIONS", "/o:PathOption=CmdTools" -Wait -NoNewWindow

    Remove-Item $installerPath -Force -ErrorAction SilentlyContinue

    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

    if (Check-Git) {
        Write-Host "[INFO] Git installed successfully." -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Git installation failed. Please restart your terminal and try again." -ForegroundColor Red
        exit 1
    }
}

# --- Main ---
if (Check-Git) {
    exit 0
}

Write-Host "[WARN] git is not installed." -ForegroundColor Yellow
Install-GitWindows
