# Cloud Agent Sandbox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace `cloudbuild:scaffold` with `cloudbuild:cloud_agent_sandbox:init` that initializes a cloud AI Agent development environment by running orchestrated scripts (env check, MCP install+config, Skills install, Plugins install).

**Architecture:** The `init.ts` command is a thin wrapper that delegates to `init.sh` via `ScriptRunner`. The `init.sh` script orchestrates individual scripts in sequence. `ScriptRunner` is extended to support `'js'` type for running standalone `.js` scripts with `node`.

**Tech Stack:** TypeScript (Oclif v4), Shell scripts, Node.js standalone scripts, Vitest for testing, execa for process execution.

---

## File Structure

| Action | File | Responsibility |
|--------|------|----------------|
| Delete | `packages/plugin-cloudbuild/src/commands/cloudbuild/scaffold.ts` | Remove old scaffold command |
| Modify | `packages/shared/src/types.ts:3` | Add `'js'` to ScriptType union |
| Modify | `packages/shared/src/script-runner.ts:5-8,14` | Add `js` interpreter mapping |
| Modify | `packages/shared/src/__tests__/script-runner.test.ts` | Add test for `js` type |
| Modify | `packages/cli/package.json:64-80` | Register `cloudbuild:cloud_agent_sandbox` topic |
| Modify | `packages/plugin-cloudbuild/package.json:24-26` | Register subtopic in plugin |
| Create | `packages/plugin-cloudbuild/src/commands/cloudbuild/cloud_agent_sandbox/init.ts` | Command entry point |
| Create | `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/init.sh` | Orchestration script |
| Create | `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/check-env.sh` | Environment validation |
| Create | `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-mcp.js` | MCP install + config |
| Create | `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-skills.sh` | Skills install |
| Create | `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-plugins.sh` | Plugins install |

---

### Task 1: Extend ScriptRunner with `'js'` type

**Files:**
- Modify: `packages/shared/src/types.ts:3`
- Modify: `packages/shared/src/script-runner.ts:5-8,14`
- Modify: `packages/shared/src/__tests__/script-runner.test.ts`

- [ ] **Step 1: Write the failing test**

Add this test at the end of the existing `describe('ScriptRunner', ...)` block in `packages/shared/src/__tests__/script-runner.test.ts`, before the closing `})`:

```typescript
  it('runs a js script with node', async () => {
    vi.mocked(execa).mockResolvedValueOnce({
      stdout: 'js output',
      stderr: '',
      exitCode: 0,
    } as any)

    const result = await runner.run({
      type: 'js',
      path: '/tmp/test.js',
      args: ['--arg1'],
    })
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe('js output')
    expect(execa).toHaveBeenCalledWith(
      'node',
      ['/tmp/test.js', '--arg1'],
      expect.any(Object)
    )
  })
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run packages/shared/src/__tests__/script-runner.test.ts`
Expected: FAIL — TypeScript error because `'js'` is not assignable to `ScriptType`

- [ ] **Step 3: Update ScriptType**

In `packages/shared/src/types.ts:3`, change:

```typescript
export type ScriptType = 'node' | 'shell' | 'python'
```

to:

```typescript
export type ScriptType = 'node' | 'shell' | 'python' | 'js'
```

- [ ] **Step 4: Update ScriptRunner interpreter mapping**

In `packages/shared/src/script-runner.ts:5-8`, change:

```typescript
const INTERPRETERS: Record<string, string> = {
  shell: 'bash',
  python: 'python3',
}
```

to:

```typescript
const INTERPRETERS: Record<string, string> = {
  shell: 'bash',
  python: 'python3',
  js: 'node',
}
```

In `packages/shared/src/script-runner.ts:14`, change:

```typescript
    const command = type === 'node' ? 'node' : INTERPRETERS[type]
```

to:

```typescript
    const command = (type === 'node' || type === 'js') ? 'node' : INTERPRETERS[type]
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run packages/shared/src/__tests__/script-runner.test.ts`
Expected: ALL PASS

- [ ] **Step 6: Commit**

```bash
git add packages/shared/src/types.ts packages/shared/src/script-runner.ts packages/shared/src/__tests__/script-runner.test.ts
git commit -m "feat(shared): add 'js' script type to ScriptRunner"
```

---

### Task 2: Delete scaffold command

**Files:**
- Delete: `packages/plugin-cloudbuild/src/commands/cloudbuild/scaffold.ts`

- [ ] **Step 1: Delete the scaffold command file**

```bash
rm packages/plugin-cloudbuild/src/commands/cloudbuild/scaffold.ts
```

- [ ] **Step 2: Verify build still works**

Run: `cd packages/plugin-cloudbuild && npx tsup`
Expected: Build succeeds with no errors (no remaining command files to glob)

- [ ] **Step 3: Run existing tests**

Run: `pnpm -r test`
Expected: All tests pass

- [ ] **Step 4: Commit**

```bash
git add -u packages/plugin-cloudbuild/src/commands/cloudbuild/scaffold.ts
git commit -m "refactor(cloudbuild): remove scaffold command"
```

---

### Task 3: Create the `cloud_agent_sandbox:init` command

**Files:**
- Create: `packages/plugin-cloudbuild/src/commands/cloudbuild/cloud_agent_sandbox/init.ts`
- Modify: `packages/cli/package.json:64-80`
- Modify: `packages/plugin-cloudbuild/package.json:24-26`

- [ ] **Step 1: Create the command directory**

```bash
mkdir -p packages/plugin-cloudbuild/src/commands/cloudbuild/cloud_agent_sandbox
```

- [ ] **Step 2: Write the init command**

Create `packages/plugin-cloudbuild/src/commands/cloudbuild/cloud_agent_sandbox/init.ts`:

```typescript
import { Flags } from '@oclif/core'
import { BaseCommand, ScriptRunner, Spinner } from '@buildmate/shared'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export default class CloudAgentSandboxInit extends BaseCommand<typeof CloudAgentSandboxInit> {
  static description = 'Initialize a Cloud Agent Sandbox environment'
  static examples = [
    '<%= config.bin %> cloudbuild:cloud_agent_sandbox:init',
    '<%= config.bin %> cloudbuild:cloud_agent_sandbox:init --skip-check',
    '<%= config.bin %> cloudbuild:cloud_agent_sandbox:init --only mcp,skills',
  ]

  static flags = {
    ...BaseCommand.baseFlags,
    'skip-check': Flags.boolean({
      description: 'Skip environment validation',
      default: false,
    }),
    only: Flags.string({
      description: 'Only run specified components (comma-separated: mcp,skills,plugins)',
    }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(CloudAgentSandboxInit)

    const scriptPath = getInitScriptPath()
    const args: string[] = []
    if (flags['skip-check']) args.push('--skip-check')
    if (flags.only) args.push('--only', flags.only)

    const spinner = new Spinner('Initializing Cloud Agent Sandbox...')
    spinner.start()

    try {
      const runner = new ScriptRunner()
      const result = await runner.run({
        type: 'shell',
        path: scriptPath,
        args,
        timeout: 600_000,
      })

      if (flags.verbose) {
        this.log(result.stdout)
      }

      spinner.succeed('Cloud Agent Sandbox initialized successfully.')
    } catch (err: any) {
      spinner.fail('Failed to initialize Cloud Agent Sandbox.')
      this.error(err.message)
    }
  }
}

function getInitScriptPath(): string {
  const thisDir = dirname(fileURLToPath(import.meta.url))
  const pkgRoot = join(thisDir, '..', '..', '..', '..')
  return join(pkgRoot, 'src', 'scripts', 'cloud_agent_sandbox', 'init.sh')
}
```

- [ ] **Step 3: Register the subtopic in the CLI package**

In `packages/cli/package.json`, add the `cloudbuild:cloud_agent_sandbox` topic inside the `"topics"` object (after the `"cloudbuild"` entry at line 78):

```json
      "cloudbuild": {
        "description": "CloudBuild commands"
      },
      "cloudbuild:cloud_agent_sandbox": {
        "description": "Cloud Agent Sandbox management"
      }
```

- [ ] **Step 4: Register the subtopic in the plugin package**

In `packages/plugin-cloudbuild/package.json`, add the subtopic inside `"oclif.topics"`:

```json
    "topics": {
      "cloudbuild": { "description": "CloudBuild commands" },
      "cloudbuild:cloud_agent_sandbox": { "description": "Cloud Agent Sandbox management" }
    }
```

- [ ] **Step 5: Build and verify**

Run: `cd packages/plugin-cloudbuild && npx tsup`
Expected: Build succeeds, output includes `dist/commands/cloudbuild/cloud_agent_sandbox/init.js`

Run: `cd packages/cli && npx tsup`
Expected: Build succeeds

- [ ] **Step 6: Verify command is discoverable**

Run: `node packages/cli/bin/run.js help cloudbuild:cloud_agent_sandbox:init`
Expected: Shows command description and flags (will error at runtime because `init.sh` doesn't exist yet, but help should work)

- [ ] **Step 7: Commit**

```bash
git add packages/plugin-cloudbuild/src/commands/cloudbuild/cloud_agent_sandbox/init.ts packages/plugin-cloudbuild/package.json packages/cli/package.json
git commit -m "feat(cloudbuild): add cloud_agent_sandbox:init command"
```

---

### Task 4: Create `init.sh` orchestration script

**Files:**
- Create: `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/init.sh`

- [ ] **Step 1: Create the scripts directory**

```bash
mkdir -p packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox
```

- [ ] **Step 2: Write init.sh**

Create `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/init.sh`:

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

- [ ] **Step 3: Make init.sh executable**

```bash
chmod +x packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/init.sh
```

- [ ] **Step 4: Commit**

```bash
git add packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/init.sh
git commit -m "feat(cloudbuild): add init.sh orchestration script"
```

---

### Task 5: Create `check-env.sh` environment check script

**Files:**
- Create: `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/check-env.sh`

- [ ] **Step 1: Write check-env.sh**

Create `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/check-env.sh`:

```bash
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
```

- [ ] **Step 2: Make check-env.sh executable**

```bash
chmod +x packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/check-env.sh
```

- [ ] **Step 3: Test check-env.sh locally**

Run: `bash packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/check-env.sh`
Expected: Prints "Checking required tools..." followed by OK lines for node, npm, npx, git, then "Environment check passed."

- [ ] **Step 4: Commit**

```bash
git add packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/check-env.sh
git commit -m "feat(cloudbuild): add check-env.sh environment validation"
```

---

### Task 6: Create `install-mcp.js` script

**Files:**
- Create: `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-mcp.js`

- [ ] **Step 1: Write install-mcp.js**

Create `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-mcp.js`:

```javascript
#!/usr/bin/env node

import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

// MCP servers to install and configure
const MCP_SERVERS = [
  {
    name: 'filesystem',
    package: '@modelcontextprotocol/server-filesystem',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem', process.cwd()],
  },
]

const CONFIG_PATH = join(homedir(), '.claude', 'claude_desktop_config.json')

function readConfig() {
  if (!existsSync(CONFIG_PATH)) {
    return { mcpServers: {} }
  }
  try {
    return JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'))
  } catch {
    return { mcpServers: {} }
  }
}

function writeConfig(config) {
  const dir = join(CONFIG_PATH, '..')
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8')
}

function installPackages() {
  for (const server of MCP_SERVERS) {
    console.log(`  Installing ${server.package}...`)
    try {
      execSync(`npm install -g ${server.package}`, {
        stdio: 'pipe',
        timeout: 120_000,
      })
      console.log(`  Installed ${server.package}`)
    } catch (err) {
      // npx-based servers don't need global install; skip gracefully
      console.log(`  Skipped global install for ${server.package} (will use npx)`)
    }
  }
}

function configureServers() {
  const config = readConfig()
  if (!config.mcpServers) {
    config.mcpServers = {}
  }

  for (const server of MCP_SERVERS) {
    config.mcpServers[server.name] = {
      command: server.command,
      args: server.args,
    }
    console.log(`  Configured MCP server: ${server.name}`)
  }

  writeConfig(config)
  console.log(`  Config written to ${CONFIG_PATH}`)
}

console.log('Installing MCP server packages...')
installPackages()

console.log('Configuring MCP servers...')
configureServers()

console.log('MCP setup complete.')
```

- [ ] **Step 2: Test install-mcp.js syntax**

Run: `node --check packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-mcp.js`
Expected: No output (syntax check passes)

- [ ] **Step 3: Commit**

```bash
git add packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-mcp.js
git commit -m "feat(cloudbuild): add install-mcp.js MCP install and config script"
```

---

### Task 7: Create `install-skills.sh` script

**Files:**
- Create: `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-skills.sh`

- [ ] **Step 1: Write install-skills.sh**

Create `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-skills.sh`:

```bash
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
```

- [ ] **Step 2: Make install-skills.sh executable**

```bash
chmod +x packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-skills.sh
```

- [ ] **Step 3: Commit**

```bash
git add packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-skills.sh
git commit -m "feat(cloudbuild): add install-skills.sh Skills install script"
```

---

### Task 8: Create `install-plugins.sh` script

**Files:**
- Create: `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-plugins.sh`

- [ ] **Step 1: Write install-plugins.sh**

Create `packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-plugins.sh`:

```bash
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
```

- [ ] **Step 2: Make install-plugins.sh executable**

```bash
chmod +x packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-plugins.sh
```

- [ ] **Step 3: Commit**

```bash
git add packages/plugin-cloudbuild/src/scripts/cloud_agent_sandbox/install-plugins.sh
git commit -m "feat(cloudbuild): add install-plugins.sh Plugins install script"
```

---

### Task 9: Build, test, and verify end-to-end

**Files:**
- No new files

- [ ] **Step 1: Build all packages**

Run: `pnpm -r build`
Expected: All packages build successfully

- [ ] **Step 2: Run all tests**

Run: `pnpm -r test`
Expected: All tests pass

- [ ] **Step 3: Verify command help**

Run: `node packages/cli/bin/run.js help cloudbuild:cloud_agent_sandbox:init`
Expected: Shows description, examples, and flags (--skip-check, --only, --verbose)

- [ ] **Step 4: Verify command execution (dry run)**

Run: `node packages/cli/bin/run.js cloudbuild:cloud_agent_sandbox:init --skip-check`
Expected: Executes init.sh (will show "Installing MCP servers..." etc., may fail on actual install steps if packages aren't available, but the orchestration flow should run through)

- [ ] **Step 5: Verify --only flag**

Run: `node packages/cli/bin/run.js cloudbuild:cloud_agent_sandbox:init --only mcp`
Expected: Only runs the MCP install step, skips environment check, Skills, and Plugins

- [ ] **Step 6: Commit final state (if any unstaged changes)**

```bash
git status
# Only commit if there are unstaged changes from the verification
```
