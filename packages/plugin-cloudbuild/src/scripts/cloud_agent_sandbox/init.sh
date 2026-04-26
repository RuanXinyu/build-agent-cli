#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Parse arguments
SKIP_CHECK=false
ONLY=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --skip-check) SKIP_CHECK=true; shift ;;
    --only) ONLY="$2"; shift 2 ;;
    *) shift ;;
  esac
done

should_run() {
  local step="$1"
  if [[ -n "$ONLY" ]]; then
    echo "$ONLY" | grep -qw "$step"
  else
    true
  fi
}

# Step 1: Environment check
if [[ "$SKIP_CHECK" == "false" ]] && should_run "check"; then
  echo "=> Checking environment..."
  bash "$SCRIPT_DIR/check-env.sh"
fi

# Step 2: Install MCP
if should_run "mcp"; then
  echo "=> Installing MCP servers..."
  node "$SCRIPT_DIR/install-mcp.js"
fi

# Step 3: Install Skills
if should_run "skills"; then
  echo "=> Installing Skills..."
  bash "$SCRIPT_DIR/install-skills.sh"
fi

# Step 4: Install Plugins
if should_run "plugins"; then
  echo "=> Installing Plugins..."
  bash "$SCRIPT_DIR/install-plugins.sh"
fi

echo "=> Cloud Agent Sandbox initialized successfully."
