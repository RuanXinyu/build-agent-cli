# CLI 打包与安装系统 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 BuildAgentCLI 创建打包脚本和跨平台安装脚本，支持通过 curl/PowerShell 一键安装。

**Architecture:** 所有脚本维护在 `packages/tools/src/scripts/` 下按 tool 分目录。打包脚本把 CLI 本体和 scripts/ 打成 tarball。install.sh 是 Linux/macOS 入口（下载、解压、编排依赖检查、npm link），install.ps1 是 Windows 入口（确保 git 可用后委托 git bash 执行 install.sh）。

**Tech Stack:** Bash, PowerShell, npm/pnpm

---

## File Structure

| 操作 | 文件 | 职责 |
|------|------|------|
| Create | `packages/tools/src/scripts/nodejs/install.sh` | Linux/macOS Node.js 检测与安装 |
| Create | `packages/tools/src/scripts/nodejs/install.ps1` | Windows Node.js 检测与安装 |
| Create | `packages/tools/src/scripts/git/install.sh` | Linux/macOS git 检测与安装 |
| Create | `packages/tools/src/scripts/git/install.ps1` | Windows git 检测与安装 |
| Create | `packages/tools/src/scripts/python/install.sh` | Linux/macOS Python 检测与安装 |
| Create | `packages/tools/src/scripts/python/install.ps1` | Windows Python 检测与安装 |
| Create | `packages/tools/src/scripts/buildagentcli/install.sh` | Linux/macOS CLI 安装入口 |
| Create | `packages/tools/src/scripts/buildagentcli/install.ps1` | Windows CLI 安装入口 |
| Create | `scripts/build/pack.sh` | 打包脚本 |

---

### Task 1: Node.js 环境脚本

**Files:**
- Create: `packages/tools/src/scripts/nodejs/install.sh`
- Create: `packages/tools/src/scripts/nodejs/install.ps1`

- [ ] **Step 1: 创建 nodejs/install.sh**

```bash
#!/usr/bin/env bash
set -euo pipefail

MIN_NODE_MAJOR=18

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

check_node() {
  if command -v node &>/dev/null; then
    local major
    major=$(node -e "console.log(process.versions.node.split('.')[0])")
    if [ "$major" -ge "$MIN_NODE_MAJOR" ]; then
      info "Node.js $(node --version) detected (>= ${MIN_NODE_MAJOR})."
      return 0
    else
      warn "Node.js $(node --version) detected but version < ${MIN_NODE_MAJOR}."
      return 1
    fi
  fi
  return 1
}

install_node_linux() {
  local arch
  arch=$(uname -m)
  case "$arch" in
    x86_64)  arch="x64" ;;
    aarch64) arch="arm64" ;;
    *)
      error "Unsupported architecture: $arch"
      exit 1
      ;;
  esac

  local node_version
  # Fetch latest LTS version
  node_version=$(curl -fsSL https://nodejs.org/dist/index.json | grep -o '"version":"v[^"]*"' | head -1 | cut -d'"' -f4 | sed 's/^v//')

  if [ -z "$node_version" ]; then
    error "Failed to determine latest Node.js LTS version."
    exit 1
  fi

  local tarball="node-v${node_version}-linux-${arch}.tar.xz"
  local url="https://nodejs.org/dist/v${node_version}/${tarball}"

  info "Downloading Node.js v${node_version} for linux-${arch}..."
  local tmpdir
  tmpdir=$(mktemp -d)
  curl -fsSL -o "${tmpdir}/${tarball}" "$url"

  info "Installing Node.js v${node_version} to /usr/local..."
  sudo tar -xJf "${tmpdir}/${tarball}" -C /usr/local --strip-components=1

  rm -rf "$tmpdir"

  if check_node; then
    info "Node.js installed successfully."
  else
    error "Node.js installation failed."
    exit 1
  fi
}

install_node_macos() {
  if command -v brew &>/dev/null; then
    info "Installing Node.js via Homebrew..."
    brew install node@18
    brew link node@18 2>/dev/null || true
  else
    error "Homebrew not found. Please install Node.js manually."
    exit 1
  fi

  if check_node; then
    info "Node.js installed successfully."
  else
    error "Node.js installation failed."
    exit 1
  fi
}

# --- Main ---
if check_node; then
  exit 0
fi

warn "Node.js >= ${MIN_NODE_MAJOR} is required but not found."

OS="$(uname -s)"
case "$OS" in
  Linux)
    install_node_linux
    ;;
  Darwin)
    install_node_macos
    ;;
  *)
    error "Unsupported OS: $OS"
    exit 1
    ;;
esac
```

- [ ] **Step 2: 创建 nodejs/install.ps1**

```powershell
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

    # Refresh PATH for current session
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
```

- [ ] **Step 3: 提交**

```bash
git add packages/tools/src/scripts/nodejs/
git commit -m "feat(tools): add Node.js environment check and install scripts"
```

---

### Task 2: Git 环境脚本

**Files:**
- Create: `packages/tools/src/scripts/git/install.sh`
- Create: `packages/tools/src/scripts/git/install.ps1`

- [ ] **Step 1: 创建 git/install.sh**

```bash
#!/usr/bin/env bash
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

check_git() {
  if command -v git &>/dev/null; then
    info "git $(git --version | awk '{print $3}') detected."
    return 0
  fi
  return 1
}

install_git_linux() {
  if command -v apt-get &>/dev/null; then
    sudo apt-get update -qq
    sudo apt-get install -y -qq git
  elif command -v yum &>/dev/null; then
    sudo yum install -y git
  elif command -v dnf &>/dev/null; then
    sudo dnf install -y git
  elif command -v apk &>/dev/null; then
    sudo apk add git
  else
    error "No supported package manager found. Please install git manually."
    exit 1
  fi
}

install_git_macos() {
  if command -v brew &>/dev/null; then
    brew install git
  elif command -v port &>/dev/null; then
    sudo port install git
  else
    error "No supported package manager found. Please install git manually."
    exit 1
  fi
}

# --- Main ---
if check_git; then
  exit 0
fi

warn "git is not installed."

OS="$(uname -s)"
case "$OS" in
  Linux)
    install_git_linux
    ;;
  Darwin)
    install_git_macos
    ;;
  *)
    error "Unsupported OS: $OS"
    exit 1
    ;;
esac

if check_git; then
  info "git installed successfully."
else
  error "git installation failed."
  exit 1
fi
```

- [ ] **Step 2: 创建 git/install.ps1**

```powershell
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

    $latestUrl = "https://github.com/git-for-windows/git/releases/latest/download/Git-2.47.1-64-bit.exe"
    $installerPath = "$env:TEMP\git-install.exe"

    # Follow redirect to get actual URL
    $response = Invoke-WebRequest -Uri "https://github.com/git-for-windows/git/releases/latest" -MaximumRedirection 0 -ErrorAction SilentlyContinue
    $latestTag = if ($response.Headers.Location) { $response.Headers.Location -replace '.*tag/', '' } else { "v2.47.1.windows.1" }
    $version = $latestTag -replace '^v', '' -replace '\.windows\.\d+$', ''
    $downloadUrl = "https://github.com/git-for-windows/git/releases/download/${latestTag}/Git-${version}-64-bit.exe"

    Invoke-WebRequest -Uri $downloadUrl -OutFile $installerPath

    Write-Host "[INFO] Installing Git (silent)..." -ForegroundColor Green
    Start-Process $installerPath -ArgumentList "/VERYSILENT", "/NORESTART", "/NOCANCEL", "/SP-", "/CLOSEAPPLICATIONS", "/RESTARTAPPLICATIONS", "/o:PathOption=CmdTools" -Wait -NoNewWindow

    Remove-Item $installerPath -Force -ErrorAction SilentlyContinue

    # Refresh PATH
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
```

- [ ] **Step 3: 提交**

```bash
git add packages/tools/src/scripts/git/
git commit -m "feat(tools): add Git environment check and install scripts"
```

---

### Task 3: Python 环境脚本

**Files:**
- Create: `packages/tools/src/scripts/python/install.sh`
- Create: `packages/tools/src/scripts/python/install.ps1`

- [ ] **Step 1: 创建 python/install.sh**

```bash
#!/usr/bin/env bash
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

check_python() {
  if command -v python3 &>/dev/null; then
    info "Python $(python3 --version) detected."
    return 0
  fi
  if command -v python &>/dev/null; then
    local major
    major=$(python -c "import sys; print(sys.version_info[0])")
    if [ "$major" -ge 3 ]; then
      info "Python $(python --version) detected."
      return 0
    fi
  fi
  return 1
}

install_python_linux() {
  if command -v apt-get &>/dev/null; then
    sudo apt-get update -qq
    sudo apt-get install -y -qq python3 python3-pip
  elif command -v yum &>/dev/null; then
    sudo yum install -y python3 python3-pip
  elif command -v dnf &>/dev/null; then
    sudo dnf install -y python3 python3-pip
  elif command -v apk &>/dev/null; then
    sudo apk add python3 py3-pip
  else
    error "No supported package manager found. Please install Python 3 manually."
    exit 1
  fi
}

install_python_macos() {
  if command -v brew &>/dev/null; then
    brew install python3
  else
    error "Homebrew not found. Please install Python 3 manually."
    exit 1
  fi
}

# --- Main ---
if check_python; then
  exit 0
fi

warn "Python 3 is not installed."

OS="$(uname -s)"
case "$OS" in
  Linux)
    install_python_linux
    ;;
  Darwin)
    install_python_macos
    ;;
  *)
    error "Unsupported OS: $OS"
    exit 1
    ;;
esac

if check_python; then
  info "Python installed successfully."
else
  error "Python installation failed."
  exit 1
fi
```

- [ ] **Step 2: 创建 python/install.ps1**

```powershell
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

    # Refresh PATH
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
```

- [ ] **Step 3: 提交**

```bash
git add packages/tools/src/scripts/python/
git commit -m "feat(tools): add Python environment check and install scripts"
```

---

### Task 4: CLI 安装编排脚本

**Files:**
- Create: `packages/tools/src/scripts/buildagentcli/install.sh`
- Create: `packages/tools/src/scripts/buildagentcli/install.ps1`

- [ ] **Step 1: 创建 buildagentcli/install.sh**

```bash
#!/usr/bin/env bash
set -euo pipefail

# --- Configuration ---
BASE_URL="${BUILDAGENTCLI_BASE_URL:-https://xxx}"
DOWNLOAD_URL="${BASE_URL}/builds"
DEFAULT_VERSION="latest"
INSTALL_DIR="${HOME}/.buildagentcli"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

info()  { echo -e "${GREEN}[INFO]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

# --- Parse arguments ---
VERSION="${DEFAULT_VERSION}"
SCRIPTS_DIR=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --version)
      VERSION="$2"
      shift 2
      ;;
    --scripts-dir)
      SCRIPTS_DIR="$2"
      shift 2
      ;;
    *)
      error "Unknown option: $1"
      echo "Usage: install.sh [--version <version>] [--scripts-dir <path>]"
      exit 1
      ;;
  esac
done

# --- Resolve latest version ---
if [ "$VERSION" = "latest" ]; then
  info "Resolving latest version..."
  VERSION=$(curl -fsSL "${DOWNLOAD_URL}/latest-version.txt" 2>/dev/null || echo "")
  if [ -z "$VERSION" ]; then
    error "Failed to resolve latest version from ${DOWNLOAD_URL}/latest-version.txt"
    exit 1
  fi
  info "Latest version: ${VERSION}"
fi

TARGET_DIR="${INSTALL_DIR}/versions/${VERSION}"
TARBALL="buildagentcli-v${VERSION}.tar.gz"

info "Installing BuildAgentCLI v${VERSION} to ${TARGET_DIR}"

# --- Download tarball ---
if [ ! -f "${TARGET_DIR}/.complete" ]; then
  TMPDIR=$(mktemp -d)
  trap 'rm -rf "$TMPDIR"' EXIT

  TARBALL_URL="${DOWNLOAD_URL}/${TARBALL}"
  info "Downloading ${TARBALL_URL}..."
  curl -fsSL -o "${TMPDIR}/${TARBALL}" "$TARBALL_URL"

  # --- Extract ---
  mkdir -p "$TARGET_DIR"
  info "Extracting..."
  tar -xzf "${TMPDIR}/${TARBALL}" -C "$TARGET_DIR"

  touch "${TARGET_DIR}/.complete"
  info "Extraction complete."
else
  info "Version ${VERSION} already extracted, skipping download."
fi

# --- Determine scripts dir for dependency checks ---
if [ -z "$SCRIPTS_DIR" ]; then
  SCRIPTS_DIR="${TARGET_DIR}/scripts/tools"
fi

# --- Environment checks ---
info "Checking environment dependencies..."

# Check Node.js
if ! command -v node &>/dev/null || [ "$(node -e 'console.log(process.versions.node.split(".")[0])')" -lt 18 ]; then
  warn "Node.js >= 18 not found. Installing..."
  if [ -f "${SCRIPTS_DIR}/nodejs/install.sh" ]; then
    bash "${SCRIPTS_DIR}/nodejs/install.sh"
  else
    error "Node.js install script not found at ${SCRIPTS_DIR}/nodejs/install.sh"
    exit 1
  fi
fi

# Check git
if ! command -v git &>/dev/null; then
  warn "git not found. Installing..."
  if [ -f "${SCRIPTS_DIR}/git/install.sh" ]; then
    bash "${SCRIPTS_DIR}/git/install.sh"
  else
    error "git install script not found at ${SCRIPTS_DIR}/git/install.sh"
    exit 1
  fi
fi

# --- npm link ---
info "Linking CLI globally..."
cd "${TARGET_DIR}/cli"
npm link

# --- Verify ---
info "Verifying installation..."
if command -v bac &>/dev/null; then
  info "BuildAgentCLI installed successfully!"
  bac --version
else
  error "Installation verification failed. 'bac' command not found in PATH."
  error "You may need to restart your terminal or run: hash -r"
  exit 1
fi
```

- [ ] **Step 2: 创建 buildagentcli/install.ps1**

```powershell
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

    # Run the git install script
    $scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
    $gitInstallScript = Join-Path $scriptDir "git\install.ps1"

    if (Test-Path $gitInstallScript) {
        powershell -ExecutionPolicy Bypass -File $gitInstallScript
    } else {
        # Download and run standalone
        $gitInstallerUrl = "https://github.com/git-for-windows/git/releases/latest/download/Git-2.47.1-64-bit.exe"
        $installerPath = "$env:TEMP\git-install.exe"
        Write-Host "[INFO] Downloading Git for Windows..." -ForegroundColor Green
        Invoke-WebRequest -Uri $gitInstallerUrl -OutFile $installerPath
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
    # Common git bash locations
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
    # Try PATH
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

# Step 1: Ensure git is available
Install-GitIfNeeded

# Step 2: Find git bash
$gitBash = Find-GitBash
if (-not $gitBash) {
    Write-Host "[ERROR] Cannot find Git Bash. Please ensure Git for Windows is installed." -ForegroundColor Red
    exit 1
}

Write-Host "[INFO] Using Git Bash at: $gitBash" -ForegroundColor Green

# Step 3: Delegate to install.sh
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$installSh = Join-Path $scriptDir "install.sh"

# Build argument string
$args = @()
if ($args.Count -gt 0) {
    $argStr = $args -join ' '
} else {
    $argStr = ""
}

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
```

- [ ] **Step 3: 提交**

```bash
git add packages/tools/src/scripts/buildagentcli/
git commit -m "feat(tools): add BuildAgentCLI install orchestrator scripts"
```

---

### Task 5: 打包脚本

**Files:**
- Create: `scripts/build/pack.sh`

- [ ] **Step 1: 创建 scripts/build/pack.sh**

```bash
#!/usr/bin/env bash
set -euo pipefail

# --- Configuration ---
ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
CLI_DIR="${ROOT_DIR}/packages/cli"
TOOLS_SCRIPTS_DIR="${ROOT_DIR}/packages/tools/src/scripts"
OUTPUT_DIR="${ROOT_DIR}/dist"

# --- Read version ---
VERSION=$(node -e "console.log(require('${CLI_DIR}/package.json').version)")
TARBALL_NAME="buildagentcli-v${VERSION}.tar.gz"

RED='\033[0;31m'
GREEN='\033[0;32m'
NC='\033[0m'

info() { echo -e "${GREEN}[INFO]${NC} $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }

info "Packing BuildAgentCLI v${VERSION}..."

# --- Step 1: Build ---
info "Building all packages..."
cd "$ROOT_DIR"
pnpm build

# --- Step 2: Generate manifest ---
info "Generating oclif manifest..."
cd "$CLI_DIR"
npx oclif manifest

# --- Step 3: Create staging directory ---
STAGING_DIR=$(mktemp -d)
trap 'rm -rf "$STAGING_DIR"' EXIT

info "Staging directory: ${STAGING_DIR}"

# --- Step 4: Copy CLI files ---
info "Copying CLI files..."
CLI_STAGING="${STAGING_DIR}/cli"
mkdir -p "$CLI_STAGING"

cp -r "${CLI_DIR}/bin" "$CLI_STAGING/"
cp -r "${CLI_DIR}/dist" "$CLI_STAGING/"
cp "${CLI_DIR}/package.json" "$CLI_STAGING/"
cp "${CLI_DIR}/oclif.manifest.json" "$CLI_STAGING/" 2>/dev/null || true

# --- Step 5: Install production dependencies ---
info "Installing production dependencies..."
cd "$CLI_STAGING"

# Replace workspace:* with file: references for the monorepo packages
# First, copy workspace packages into staging
WORKSPACE_PKGS=("shared" "cloudbuild" "tools")
for pkg in "${WORKSPACE_PKGS[@]}"; do
  pkg_dir="${ROOT_DIR}/packages/${pkg}"
  if [ -d "$pkg_dir" ]; then
    pkg_staging="${STAGING_DIR}/_workspace/${pkg}"
    mkdir -p "$pkg_staging"
    cp -r "${pkg_dir}/dist" "$pkg_staging/" 2>/dev/null || true
    cp "${pkg_dir}/package.json" "$pkg_staging/"
  fi
done

# Rewrite workspace:* in package.json to file: references
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
for (const dep of Object.keys(pkg.dependencies || {})) {
  if (pkg.dependencies[dep] === 'workspace:*') {
    const name = dep.replace('@buildmate/commands-', '').replace('@buildmate/', '');
    const mapping = { cloudbuild: 'cloudbuild', tools: 'tools', shared: 'shared' };
    const dir = mapping[name] || name;
    pkg.dependencies[dep] = 'file:../_workspace/' + dir;
  }
}
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
"

npm install --production --no-package-lock 2>/dev/null || npm install --production --no-package-lock

# Clean up workspace staging
rm -rf "${STAGING_DIR}/_workspace"

# Remove oclif.manifest.json from files list since it's already copied
# (it's referenced in the published package)

# --- Step 6: Copy scripts ---
info "Copying tool scripts..."
SCRIPTS_STAGING="${STAGING_DIR}/scripts/tools"
mkdir -p "$SCRIPTS_STAGING"

if [ -d "$TOOLS_SCRIPTS_DIR" ]; then
  cp -r "$TOOLS_SCRIPTS_DIR"/* "$SCRIPTS_STAGING/"
  # Make shell scripts executable
  find "$SCRIPTS_STAGING" -name "*.sh" -exec chmod +x {} \;
fi

# --- Step 7: Create tarball ---
mkdir -p "$OUTPUT_DIR"
cd "$STAGING_DIR"

info "Creating tarball: ${TARBALL_NAME}..."
tar -czf "${OUTPUT_DIR}/${TARBALL_NAME}" -C "$STAGING_DIR" .

# --- Done ---
TARBALL_SIZE=$(du -h "${OUTPUT_DIR}/${TARBALL_NAME}" | cut -f1)
info "Pack complete: ${OUTPUT_DIR}/${TARBALL_NAME} (${TARBALL_SIZE})"
info "Contents:"
tar -tzf "${OUTPUT_DIR}/${TARBALL_NAME}" | head -20
info "..."
info "Total files: $(tar -tzf "${OUTPUT_DIR}/${TARBALL_NAME}" | wc -l)"
```

- [ ] **Step 2: 提交**

```bash
mkdir -p scripts/build
git add scripts/build/pack.sh
git commit -m "feat(scripts): add CLI packaging script"
```

---

### Task 6: 最终验证

- [ ] **Step 1: 验证脚本文件结构**

```bash
find D:/codes/BuildMate/build-agent-cli/packages/tools/src/scripts -type f | sort
```

Expected 输出：
```
.../scripts/buildagentcli/install.ps1
.../scripts/buildagentcli/install.sh
.../scripts/git/install.ps1
.../scripts/git/install.sh
.../scripts/nodejs/install.ps1
.../scripts/nodejs/install.sh
.../scripts/python/install.ps1
.../scripts/python/install.sh
```

- [ ] **Step 2: 验证 shell 脚本语法**

```bash
bash -n packages/tools/src/scripts/buildagentcli/install.sh
bash -n packages/tools/src/scripts/nodejs/install.sh
bash -n packages/tools/src/scripts/git/install.sh
bash -n packages/tools/src/scripts/python/install.sh
bash -n scripts/build/pack.sh
```

Expected: 无输出（语法检查通过）

- [ ] **Step 3: 验证项目构建和测试不受影响**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm build
pnpm test
```

Expected: 构建成功，所有测试通过

- [ ] **Step 4: 验证打包脚本（dry run 检查语法）**

```bash
bash -n scripts/build/pack.sh
```

Expected: 无输出（语法检查通过）

注意：完整的打包测试需要在 Linux/macOS 环境或 CI 中执行（需要 bash、tar 等工具）。在 Windows Git Bash 下可以验证语法但不能完整执行打包流程。
