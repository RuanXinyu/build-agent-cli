#!/bin/bash
set -euo pipefail

check_command() {
  local name="$1"
  local min_version="$2"
  local version_cmd="$3"

  if ! command -v "$name" &>/dev/null; then
    echo "ERROR: $name is not installed." >&2
    echo "  Install it from: https://nodejs.org (includes npm/npx)" >&2
    return 1
  fi

  if [[ -n "$min_version" ]]; then
    local version
    version=$($version_cmd 2>/dev/null | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -1)
    local major
    major=$(echo "$version" | cut -d. -f1)
    if [[ -n "$major" && "$major" -lt "$min_version" ]]; then
      echo "ERROR: $name version $version is below minimum required version $min_version.0.0" >&2
      return 1
    fi
  fi

  echo "  OK: $name"
}

echo "Checking required tools..."

check_command "node" "18" "node --version"
check_command "npm" "" "npm --version"
check_command "npx" "" "npx --version"
check_command "git" "" "git --version"

echo "Environment check passed."
