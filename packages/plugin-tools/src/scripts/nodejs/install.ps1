#Requires -RunAsAdministrator
$ErrorActionPreference = "Stop"

$MinNodeMajor = 18

function Check-Node {
    try {
        $version = (node --version 2>$null) -replace '^v', ''
        $major = $version.Split('.')[0]
        if ([int]$major -ge $MinNodeMajor) {
            Write-Host "[INFO] Node.js v$version detected (>= $MinNodeMajor)." -ForegroundColor Green
            return $true
        } else {
            Write-Host "[WARN] Node.js v$version detected but version < $MinNodeMajor." -ForegroundColor Yellow
            return $false
        }
    } catch {
        return $false
    }
}

function Install-NodeWindows {
    $nodeVersion = (Invoke-RestMethod https://nodejs.org/dist/index.json)[0].version -replace '^v', ''

    Write-Host "[INFO] Downloading Node.js v$nodeVersion for Windows..." -ForegroundColor Green

    $installerUrl = "https://nodejs.org/dist/v$nodeVersion/node-v$nodeVersion-x64.msi"
    $installerPath = "$env:TEMP\node-install.msi"

    Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath

    Write-Host "[INFO] Installing Node.js v$nodeVersion (silent)..." -ForegroundColor Green
    Start-Process msiexec.exe -ArgumentList "/i", $installerPath, "/qn", "/norestart" -Wait -NoNewWindow

    Remove-Item $installerPath -Force -ErrorAction SilentlyContinue

    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

    if (Check-Node) {
        Write-Host "[INFO] Node.js installed successfully." -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Node.js installation failed. Please restart your terminal and try again." -ForegroundColor Red
        exit 1
    }
}

# --- Main ---
if (Check-Node) {
    exit 0
}

Write-Host "[WARN] Node.js >= $MinNodeMajor is required but not found." -ForegroundColor Yellow
Install-NodeWindows
