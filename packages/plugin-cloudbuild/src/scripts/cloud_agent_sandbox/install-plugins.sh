#!/bin/bash
set -euo pipefail

# Plugins to install (name format)
PLUGINS=(
  # Add plugin entries here, e.g.:
  # "@org/my-plugin"
)

if [[ ${#PLUGINS[@]} -eq 0 ]]; then
  echo "  No Plugins configured for installation. Skipping."
  exit 0
fi

for plugin in "${PLUGINS[@]}"; do
  echo "  Installing Plugin: $plugin..."
  if command -v claude &>/dev/null; then
    claude plugin install "$plugin" 2>/dev/null && echo "  Installed: $plugin" || echo "  Failed to install: $plugin (skipping)"
  else
    echo "  WARNING: 'claude' CLI not found. Cannot install Plugin: $plugin" >&2
  fi
done

echo "Plugins installation complete."
