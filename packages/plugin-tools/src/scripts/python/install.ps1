#Requires -RunAsAdministrator
$ErrorActionPreference = "Stop"

function Check-Python {
    try {
        $version = python --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "[INFO] $version detected." -ForegroundColor Green
            return $true
        }
    } catch {}
    try {
        $version = python3 --version 2>&1
        if ($LASTEXITCODE -eq 0) {
            Write-Host "[INFO] $version detected." -ForegroundColor Green
            return $true
        }
    } catch {}
    return $false
}

function Install-PythonWindows {
    Write-Host "[INFO] Downloading Python 3..." -ForegroundColor Green

    $releasesUrl = "https://www.python.org/downloads/"
    $page = Invoke-WebRequest -Uri $releasesUrl -UseBasicParsing
    $match = [regex]::Match($page.Content, 'href="(https://www\.python\.org/ftp/python/[^"]+/python-[^"]+amd64\.exe)"')
    if (-not $match.Success) {
        Write-Host "[ERROR] Could not find Python download URL." -ForegroundColor Red
        exit 1
    }
    $downloadUrl = $match.Groups[1].Value
    $installerPath = "$env:TEMP\python-install.exe"

    Invoke-WebRequest -Uri $downloadUrl -OutFile $installerPath

    Write-Host "[INFO] Installing Python (silent)..." -ForegroundColor Green
    Start-Process $installerPath -ArgumentList "/quiet", "InstallAllUsers=0", "PrependPath=1", "Include_pip=1" -Wait -NoNewWindow

    Remove-Item $installerPath -Force -ErrorAction SilentlyContinue

    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

    if (Check-Python) {
        Write-Host "[INFO] Python installed successfully." -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Python installation failed. Please restart your terminal and try again." -ForegroundColor Red
        exit 1
    }
}

# --- Main ---
if (Check-Python) {
    exit 0
}

Write-Host "[WARN] Python 3 is not installed." -ForegroundColor Yellow
Install-PythonWindows
