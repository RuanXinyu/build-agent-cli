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
