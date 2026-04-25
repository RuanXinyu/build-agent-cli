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
