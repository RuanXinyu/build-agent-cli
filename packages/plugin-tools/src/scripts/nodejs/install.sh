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
