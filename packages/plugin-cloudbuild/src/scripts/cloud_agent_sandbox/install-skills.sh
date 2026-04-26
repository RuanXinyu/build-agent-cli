#!/bin/bash
set -euo pipefail

# Skills to install (name@source format)
SKILLS=(
  # Add skill entries here, e.g.:
  # "my-skill@npm:@org/my-skill"
)

if [[ ${#SKILLS[@]} -eq 0 ]]; then
  echo "  No Skills configured for installation. Skipping."
  exit 0
fi

for skill in "${SKILLS[@]}"; do
  echo "  Installing Skill: $skill..."
  if command -v claude &>/dev/null; then
    claude skill install "$skill" 2>/dev/null && echo "  Installed: $skill" || echo "  Failed to install: $skill (skipping)"
  else
    echo "  WARNING: 'claude' CLI not found. Cannot install Skill: $skill" >&2
  fi
done

echo "Skills installation complete."
