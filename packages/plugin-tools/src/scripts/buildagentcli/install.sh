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
