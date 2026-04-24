#!/usr/bin/env bash
set -euo pipefail

PROJECT_NAME="$1"
TEMPLATE="${2:-react}"

echo "Creating project: $PROJECT_NAME with template: $TEMPLATE"

mkdir -p "$PROJECT_NAME"
cd "$PROJECT_NAME"

case "$TEMPLATE" in
  react)
    echo '{"name": "'"$PROJECT_NAME"'", "scripts": {}}' > package.json
    echo "# $PROJECT_NAME (React)" > README.md
    mkdir -p src public
    ;;
  vue)
    echo '{"name": "'"$PROJECT_NAME"'", "scripts": {}}' > package.json
    echo "# $PROJECT_NAME (Vue)" > README.md
    mkdir -p src public
    ;;
  vanilla)
    echo '{"name": "'"$PROJECT_NAME"'", "scripts": {}}' > package.json
    echo "# $PROJECT_NAME (Vanilla)" > README.md
    mkdir -p src
    ;;
  *)
    echo "Unknown template: $TEMPLATE" >&2
    exit 1
    ;;
esac

echo "Project $PROJECT_NAME created successfully"
