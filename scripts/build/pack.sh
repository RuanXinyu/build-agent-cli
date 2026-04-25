#!/usr/bin/env bash
set -euo pipefail

# --- Configuration ---
ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
CLI_DIR="${ROOT_DIR}/packages/cli"
TOOLS_SCRIPTS_DIR="${ROOT_DIR}/packages/plugin-tools/src/scripts"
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

# Copy workspace packages into staging for local resolution
WORKSPACE_PKGS=("shared" "plugin-cloudbuild" "plugin-tools")
for pkg in "${WORKSPACE_PKGS[@]}"; do
  pkg_dir="${ROOT_DIR}/packages/${pkg}"
  if [ -d "$pkg_dir" ]; then
    pkg_staging="${STAGING_DIR}/_workspace/${pkg}"
    mkdir -p "$pkg_staging"
    cp -r "${pkg_dir}/dist" "$pkg_staging/" 2>/dev/null || true
    cp "${pkg_dir}/package.json" "$pkg_staging/"
  fi
done

# Rewrite workspace:* to file: references
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
for (const dep of Object.keys(pkg.dependencies || {})) {
  if (pkg.dependencies[dep] === 'workspace:*') {
    const name = dep.replace('@buildmate/commands-', '').replace('@buildmate/', '');
    const mapping = { cloudbuild: 'plugin-cloudbuild', tools: 'plugin-tools', shared: 'shared' };
    const dir = mapping[name] || name;
    pkg.dependencies[dep] = 'file:../_workspace/' + dir;
  }
}
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
"

npm install --production --no-package-lock 2>/dev/null || npm install --production --no-package-lock

# Clean up workspace staging
rm -rf "${STAGING_DIR}/_workspace"

# --- Step 6: Copy scripts ---
info "Copying tool scripts..."
SCRIPTS_STAGING="${STAGING_DIR}/scripts/tools"
mkdir -p "$SCRIPTS_STAGING"

if [ -d "$TOOLS_SCRIPTS_DIR" ]; then
  cp -r "$TOOLS_SCRIPTS_DIR"/* "$SCRIPTS_STAGING/"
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
