# Cloud Agent Sandbox Design

## Summary

Replace the `cloudbuild:scaffold` command with a new `cloudbuild:cloud_agent_sandbox:init` command that initializes a cloud-based AI Agent development environment. The command installs and configures MCP servers, Claude Code Skills, and Plugins through a set of orchestrated scripts.

## Motivation

The existing `cloudbuild:scaffold` command creates a basic project scaffold (package.json + README) which is not useful for the cloud agent development workflow. The new `cloud_agent_sandbox:init` command provides a one-step setup for a complete AI Agent development environment in the cloud.

## Design

### 1. File Structure Changes

**Delete:**
- `packages/plugin-cloudbuild/src/commands/cloudbuild/scaffold.ts`

**Create:**

```
packages/plugin-cloudbuild/
  src/commands/cloudbuild/cloud_agent_sandbox/
    init.ts                              # Command entry point
  src/scripts/cloud_agent_sandbox/
    init.sh                              # Orchestration entry (calls other scripts)
    check-env.sh                         # Environment check + dependency validation
    install-mcp.js                       # MCP server install + config (JS script)
    install-skills.sh                    # Claude Code Skills install
    install-plugins.sh                   # Claude Code Plugins install
```

### 2. Command Registration

**`packages/cli/package.json`** - add to `oclif.topics`:

```json
"cloudbuild:cloud_agent_sandbox": {
  "description": "Cloud Agent Sandbox management"
}
```

**`packages/plugin-cloudbuild/package.json`** - add to `oclif.topics`:

```json
"cloudbuild": { "description": "CloudBuild commands" },
"cloudbuild:cloud_agent_sandbox": { "description": "Cloud Agent Sandbox management" }
```

### 3. ScriptRunner Extension

**`packages/shared/src/types.ts`**:

```typescript
export type ScriptType = 'node' | 'shell' | 'python' | 'js'
```

**`packages/shared/src/script-runner.ts`**:

```typescript
const INTERPRETERS: Record<string, string> = {
  shell: 'bash',
  python: 'python3',
  js: 'node',
}

const command = (type === 'node' || type === 'js') ? 'node' : INTERPRETERS[type]
```

The `'js'` type uses `node` to execute `.js` files. It is semantically distinct from `'node'` (which runs compiled TS output) and provides a clear type for standalone JS scripts.

### 4. `init.ts` Command

The command is a thin wrapper that delegates all work to `init.sh` via `ScriptRunner`.

**Flags:**
- `--skip-check`: Skip environment validation step
- `--only <components>`: Only run specified components (comma-separated: `mcp,skills,plugins`)
- `--verbose` (inherited from BaseCommand): Show detailed output

**Behavior:**
1. Parse flags
2. Resolve `init.sh` path relative to the command file
3. Pass flags as arguments to `init.sh`
4. Execute via `ScriptRunner.run({ type: 'shell', path, args, timeout })`
5. Report success/failure

### 5. Script Orchestration (`init.sh`)

`init.sh` is the orchestration entry point that calls each step in sequence:

```bash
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
```

### 6. Individual Scripts

#### `check-env.sh` - Environment Check

Validates that required tools are installed and meet minimum version requirements:
- Node.js (>= 18)
- npm / npx
- git

Exits with error code 1 and a descriptive message if any dependency is missing.

#### `install-mcp.js` - MCP Install + Configure

A standalone Node.js script (no external dependencies beyond Node built-ins):

1. Installs MCP server npm packages globally or locally
2. Reads existing MCP config (or creates new)
3. Adds MCP server entries to the config file (`~/.claude/claude_desktop_config.json` or project-level `.mcp.json`)

Uses JS because JSON manipulation is more reliable in JS than in shell.

#### `install-skills.sh` - Skills Install

Invokes `claude` CLI commands to install predefined Skills from the Skill registry.

#### `install-plugins.sh` - Plugins Install

Invokes `claude` CLI commands to install predefined Plugins from the Plugin registry.

### 7. Script Path Resolution

The `init.ts` command resolves script paths using the same pattern as `tools:install`:

```typescript
function getScriptPath(scriptName: string): string {
  const thisDir = dirname(fileURLToPath(import.meta.url))
  const pkgRoot = join(thisDir, '..', '..', '..', '..')
  return join(pkgRoot, 'src', 'scripts', 'cloud_agent_sandbox', scriptName)
}
```

This works at dev time. For production, the build/pack process must copy `src/scripts/` into the distribution tarball.

## Scope

This design covers:
- Deleting the scaffold command
- Creating the `cloud_agent_sandbox:init` command and topic
- Creating the script suite in `src/scripts/cloud_agent_sandbox/`
- Extending `ScriptRunner` to support `'js'` type
- Script orchestration via `init.sh`

Out of scope:
- Actual MCP package names and configuration schema (to be defined per MCP spec)
- Actual Skill and Plugin package lists (to be defined per registry)
- Remote script download (future feature)
