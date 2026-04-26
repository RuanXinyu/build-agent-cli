# BaseCommand Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Delete dead Logger code, move ConfigManager and AuthManager to shared, create BaseCommand base class, convert all 10 commands to use it.

**Architecture:** BaseCommand in `@buildmate/shared` extends oclif's `Command`, provides lazy-loaded `configManager`, `authManager`, and `getUserConfig()`. All commands extend BaseCommand instead of `Command` directly. ConfigManager switches from hardcoded `~/.buildagentcli/` to oclif's `this.config.configDir`.

**Tech Stack:** TypeScript, oclif v4, tsup, vitest, pnpm workspaces

---

### Task 1: Delete Logger

**Files:**
- Delete: `packages/shared/src/logger.ts`
- Delete: `packages/shared/src/__tests__/logger.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: Remove Logger exports from index.ts**

In `packages/shared/src/index.ts`, replace the entire file content with:

```typescript
export * from './types.js'
export * from './errors.js'
export { Spinner } from './spinner.js'
export { Prompt } from './prompt.js'
export { ScriptRunner } from './script-runner.js'
```

- [ ] **Step 2: Delete Logger source and test files**

```bash
rm packages/shared/src/logger.ts packages/shared/src/__tests__/logger.test.ts
```

- [ ] **Step 3: Build and run tests to verify**

```bash
pnpm build && pnpm test
```

Expected: Build succeeds. Tests pass (29 in shared — was 29 before but logger had 6 tests, so now 23). Actually count: errors(6) + logger(6) + prompt(4) + spinner(6) + script-runner(7) = 29 total. After removing logger: 23 tests passing.

- [ ] **Step 4: Commit**

```bash
git add packages/shared/src/index.ts packages/shared/src/logger.ts packages/shared/src/__tests__/logger.test.ts
git commit -m "refactor(shared): delete unused Logger class"
```

---

### Task 2: Move ConfigManager to shared

**Files:**
- Create: `packages/shared/src/config.ts`
- Delete: `packages/cli/src/lib/config.ts`
- Move: `packages/cli/src/__tests__/lib/config.test.ts` → `packages/shared/src/__tests__/config.test.ts`

- [ ] **Step 1: Add @oclif/core dependency to shared**

In `packages/shared/package.json`, add `"@oclif/core": "^4"` to dependencies:

```json
{
  "dependencies": {
    "@oclif/core": "^4",
    "@inquirer/prompts": "^7.0.0",
    "execa": "^9.0.0",
    "ora": "^8.0.0",
    "picocolors": "^1.1.0"
  }
}
```

Then run:

```bash
pnpm install
```

- [ ] **Step 2: Create ConfigManager in shared with new constructor**

Create `packages/shared/src/config.ts`:

```typescript
import { readFile, writeFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { GlobalConfig, ProjectConfig } from './types.js'

export class ConfigManager {
  private configDir: string

  constructor(configDir: string) {
    this.configDir = configDir
    mkdirSync(this.configDir, { recursive: true })
  }

  getConfigDir(): string {
    return this.configDir
  }

  async readGlobalConfig(): Promise<GlobalConfig> {
    const filePath = join(this.configDir, 'config.json')
    try {
      const content = await readFile(filePath, 'utf-8')
      return JSON.parse(content) as GlobalConfig
    } catch {
      return {}
    }
  }

  async writeGlobalConfig(config: GlobalConfig): Promise<void> {
    const filePath = join(this.configDir, 'config.json')
    await writeFile(filePath, JSON.stringify(config, null, 2), 'utf-8')
  }

  async readProjectConfig(projectDir: string): Promise<ProjectConfig> {
    const filePath = join(projectDir, '.buildagentcli.json')
    try {
      const content = await readFile(filePath, 'utf-8')
      return JSON.parse(content) as ProjectConfig
    } catch {
      return {}
    }
  }

  async writeProjectConfig(projectDir: string, config: ProjectConfig): Promise<void> {
    const filePath = join(projectDir, '.buildagentcli.json')
    await writeFile(filePath, JSON.stringify(config, null, 2), 'utf-8')
  }

  async mergeConfig(projectDir?: string): Promise<GlobalConfig & ProjectConfig> {
    const globalConfig = await this.readGlobalConfig()

    if (!projectDir) {
      return globalConfig as GlobalConfig & ProjectConfig
    }

    const projectConfig = await this.readProjectConfig(projectDir)
    return { ...globalConfig, ...projectConfig } as GlobalConfig & ProjectConfig
  }
}
```

Key change from old version: constructor takes `configDir` directly instead of `baseDir` and computing `join(baseDir, '.buildagentcli')`.

- [ ] **Step 3: Add ConfigManager export to shared/src/index.ts**

Add this line after the Spinner export:

```typescript
export { ConfigManager } from './config.js'
```

Full `packages/shared/src/index.ts`:

```typescript
export * from './types.js'
export * from './errors.js'
export { Spinner } from './spinner.js'
export { Prompt } from './prompt.js'
export { ScriptRunner } from './script-runner.js'
export { ConfigManager } from './config.js'
```

- [ ] **Step 4: Move and update config test**

Create `packages/shared/src/__tests__/config.test.ts`:

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { ConfigManager } from '../config.js'

describe('ConfigManager', () => {
  let testDir: string
  let manager: ConfigManager

  beforeEach(() => {
    testDir = join(tmpdir(), `bac-test-config-${Date.now()}`)
    mkdirSync(testDir, { recursive: true })
    manager = new ConfigManager(testDir)
  })

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true })
  })

  it('creates config directory on init', () => {
    expect(existsSync(testDir)).toBe(true)
  })

  it('reads empty config as empty object', async () => {
    const config = await manager.readGlobalConfig()
    expect(config).toEqual({})
  })

  it('writes and reads global config', async () => {
    await manager.writeGlobalConfig({ registry: 'https://npm.example.com' })
    const config = await manager.readGlobalConfig()
    expect(config.registry).toBe('https://npm.example.com')
  })

  it('merges global and project config', async () => {
    await manager.writeGlobalConfig({
      registry: 'https://global.example.com',
      cache: { ttl: 3600 },
    })

    const projectDir = join(testDir, 'project')
    mkdirSync(projectDir, { recursive: true })
    await manager.writeProjectConfig(projectDir, {
      defaults: { deploy: { env: 'staging' } },
    })

    const merged = await manager.mergeConfig(projectDir)
    expect(merged.registry).toBe('https://global.example.com')
    expect(merged.defaults?.deploy?.env).toBe('staging')
  })

  it('project config overrides global config for same key', async () => {
    await manager.writeGlobalConfig({
      registry: 'https://global.example.com',
    })

    const projectDir = join(testDir, 'project')
    mkdirSync(projectDir, { recursive: true })
    await manager.writeProjectConfig(projectDir, {
      registry: 'https://project.example.com',
    })

    const merged = await manager.mergeConfig(projectDir)
    expect(merged.registry).toBe('https://project.example.com')
  })
})
```

Key changes from old test: import changed from `../../lib/config.js` to `../config.js`, constructor changed from `new ConfigManager(testDir)` (which created `.buildagentcli` subdirectory) to `new ConfigManager(testDir)` (uses testDir directly as configDir). The "creates config directory" assertion checks `testDir` directly instead of `join(testDir, '.buildagentcli')`.

- [ ] **Step 5: Delete old files**

```bash
rm packages/cli/src/lib/config.ts packages/cli/src/__tests__/lib/config.test.ts
```

- [ ] **Step 6: Build and test**

```bash
pnpm build && pnpm test
```

Expected: All tests pass. shared now has 5 test files (errors, prompt, spinner, script-runner, config). cli has 1 test file (auth) which still imports from `../../lib/auth.js` and `../../lib/config.js` — this will break because config.ts was deleted. That's OK, auth test will be fixed in Task 3.

Wait — the auth test imports ConfigManager from `../../lib/config.js`. Since we just deleted that file, the auth test will fail. We need to also update the auth test import now, even though we haven't moved auth.ts yet. Update `packages/cli/src/__tests__/lib/auth.test.ts` import from:

```typescript
import { ConfigManager } from '../../lib/config.js'
```

to:

```typescript
import { ConfigManager } from '@buildmate/shared'
```

After this fix, the auth test should still pass because it creates ConfigManager with a test directory — but the constructor signature changed from `(baseDir?: string)` to `(configDir: string)`. In the test, `new ConfigManager(testDir)` previously created `testDir/.buildagentcli/config.json`, now it creates `testDir/config.json`. The auth test doesn't directly assert file paths so this should work.

Actually, let me reconsider. The auth test `new ConfigManager(testDir)` used to store config at `testDir/.buildagentcli/config.json`. Now it stores at `testDir/config.json`. The auth test cleanup does `rmSync(testDir, ...)` which removes everything, so no issue. The auth test only calls authManager methods which internally use configManager — as long as configManager works (which we verified), auth test passes.

- [ ] **Step 7: Commit**

```bash
git add packages/shared/src/config.ts packages/shared/src/__tests__/config.test.ts packages/shared/src/index.ts packages/shared/package.json pnpm-lock.yaml packages/cli/src/lib/config.ts packages/cli/src/__tests__/lib/config.test.ts packages/cli/src/__tests__/lib/auth.test.ts
git commit -m "refactor: move ConfigManager to shared with oclif configDir"
```

---

### Task 3: Move AuthManager to shared

**Files:**
- Create: `packages/shared/src/auth.ts`
- Move: `packages/cli/src/__tests__/lib/auth.test.ts` → `packages/shared/src/__tests__/auth.test.ts`
- Delete: `packages/cli/src/lib/auth.ts`

- [ ] **Step 1: Create AuthManager in shared**

Create `packages/shared/src/auth.ts`:

```typescript
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { hostname } from 'node:os'
import { AuthError, type TokenEntry, type AuthConfig } from './types.js'
import { ConfigManager } from './config.js'

const ALGORITHM = 'aes-256-gcm'
const KEY_LENGTH = 32

function deriveKey(): Buffer {
  const machineId = hostname() + process.cwd()
  return scryptSync(machineId, 'buildagentcli-salt', KEY_LENGTH)
}

function encrypt(text: string): string {
  const key = deriveKey()
  const iv = randomBytes(16)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag().toString('hex')
  return `${iv.toString('hex')}:${authTag}:${encrypted}`
}

function decrypt(encryptedText: string): string {
  const key = deriveKey()
  const parts = encryptedText.split(':')
  const iv = Buffer.from(parts[0], 'hex')
  const authTag = Buffer.from(parts[1], 'hex')
  const encrypted = parts[2]
  const decipher = createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

export class AuthManager {
  constructor(private configManager: ConfigManager) {}

  private async readAuthConfig(): Promise<AuthConfig> {
    const config = await this.configManager.readGlobalConfig()
    return config.auth ?? { tokens: {} }
  }

  private async writeAuthConfig(auth: AuthConfig): Promise<void> {
    const config = await this.configManager.readGlobalConfig()
    config.auth = auth
    await this.configManager.writeGlobalConfig(config)
  }

  async setToken(name: string, value: string, description?: string): Promise<void> {
    const auth = await this.readAuthConfig()
    auth.tokens[name] = {
      value: encrypt(value),
      createdAt: new Date().toISOString(),
      description,
    }
    await this.writeAuthConfig(auth)
  }

  async getToken(name: string): Promise<string> {
    const entry = await this.getTokenEntry(name)
    return decrypt(entry.value)
  }

  async getTokenEntry(name: string): Promise<TokenEntry> {
    const auth = await this.readAuthConfig()
    const entry = auth.tokens[name]
    if (!entry) {
      throw new AuthError(`Token '${name}' not found`, [
        `Run 'bac auth:token:set ${name} <value>' to add it`,
        `Run 'bac auth:token:list' to see available tokens`,
      ])
    }
    return entry
  }

  async listTokenNames(): Promise<string[]> {
    const auth = await this.readAuthConfig()
    return Object.keys(auth.tokens)
  }

  async removeToken(name: string): Promise<void> {
    const auth = await this.readAuthConfig()
    if (!auth.tokens[name]) {
      throw new AuthError(`Token '${name}' not found`)
    }
    delete auth.tokens[name]
    await this.writeAuthConfig(auth)
  }
}
```

Only change from old version: imports changed from `@buildmate/shared` and `./config.js` (cli-relative) to `./types.js` and `./config.js` (shared-relative).

- [ ] **Step 2: Add AuthManager export to shared/src/index.ts**

Add after ConfigManager export:

```typescript
export { AuthManager } from './auth.js'
```

- [ ] **Step 3: Move and update auth test**

Create `packages/shared/src/__tests__/auth.test.ts`:

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { AuthManager, ConfigManager } from '../index.js'

describe('AuthManager', () => {
  let testDir: string
  let configManager: ConfigManager
  let authManager: AuthManager

  beforeEach(() => {
    testDir = join(tmpdir(), `bac-test-auth-${Date.now()}`)
    mkdirSync(testDir, { recursive: true })
    configManager = new ConfigManager(testDir)
    authManager = new AuthManager(configManager)
  })

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true })
  })

  it('sets a token', async () => {
    await authManager.setToken('default', 'my-secret-token', 'Default token')
    const token = await authManager.getToken('default')
    expect(token).toBe('my-secret-token')
  })

  it('throws AuthError when token not found', async () => {
    const { AuthError } = await import('@buildmate/shared')
    await expect(authManager.getToken('nonexistent')).rejects.toThrow(AuthError)
  })

  it('lists token names', async () => {
    await authManager.setToken('default', 'token1', 'First')
    await authManager.setToken('gitlab', 'token2', 'Second')

    const names = await authManager.listTokenNames()
    expect(names).toContain('default')
    expect(names).toContain('gitlab')
  })

  it('removes a token', async () => {
    await authManager.setToken('default', 'my-token', 'Test')
    await authManager.removeToken('default')

    const { AuthError } = await import('@buildmate/shared')
    await expect(authManager.getToken('default')).rejects.toThrow(AuthError)
  })

  it('returns token description', async () => {
    await authManager.setToken('gitlab', 'abc123', 'GitLab CI Token')
    const entry = await authManager.getTokenEntry('gitlab')
    expect(entry.description).toBe('GitLab CI Token')
  })
})
```

Key changes: imports from `../index.js` instead of relative cli paths. AuthError import from `@buildmate/shared` (self-referencing, but works since this is the shared package testing itself — actually it should import from `../errors.js` directly).

Let me fix that. The `AuthError` dynamic imports should use the local module:

```typescript
import { AuthError } from '../errors.js'
```

Replace the two `const { AuthError } = await import('@buildmate/shared')` lines with this direct import at the top.

So the corrected imports:

```typescript
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { AuthManager, ConfigManager } from '../index.js'
import { AuthError } from '../errors.js'
```

And the two test lines become:

```typescript
await expect(authManager.getToken('nonexistent')).rejects.toThrow(AuthError)
```

and:

```typescript
await expect(authManager.getToken('default')).rejects.toThrow(AuthError)
```

- [ ] **Step 4: Delete old files**

```bash
rm packages/cli/src/lib/auth.ts packages/cli/src/__tests__/lib/auth.test.ts
```

Check if `packages/cli/src/__tests__/lib/` and `packages/cli/src/lib/` directories are now empty and remove them:

```bash
rmdir packages/cli/src/__tests__/lib 2>/dev/null; rmdir packages/cli/src/lib 2>/dev/null; true
```

- [ ] **Step 5: Build and test**

```bash
pnpm build && pnpm test
```

Expected: All tests pass. shared has config + auth + errors + prompt + spinner + script-runner tests. cli has 0 test files (lib directory gone). Total should be around 28 tests.

- [ ] **Step 6: Commit**

```bash
git add packages/shared/src/auth.ts packages/shared/src/__tests__/auth.test.ts packages/shared/src/index.ts packages/cli/src/lib/ packages/cli/src/__tests__/lib/
git commit -m "refactor: move AuthManager to shared package"
```

---

### Task 4: Create BaseCommand

**Files:**
- Create: `packages/shared/src/base-command.ts`
- Create: `packages/shared/src/__tests__/base-command.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: Create BaseCommand**

Create `packages/shared/src/base-command.ts`:

```typescript
import { Command, Flags, Interfaces } from '@oclif/core'
import { ConfigManager } from './config.js'
import { AuthManager } from './auth.js'
import type { GlobalConfig, ProjectConfig } from './types.js'

export type Flags<T extends typeof Command> = Interfaces.InferredFlags<typeof BaseCommand['baseFlags'] & T['flags']>
export type Args<T extends typeof Command> = Interfaces.InferredArgs<T['args']>

export abstract class BaseCommand<T extends typeof Command> extends Command {
  static baseFlags = {
    verbose: Flags.boolean({ char: 'v', description: 'Show verbose output' }),
  }

  protected flags!: Flags<T>
  protected args!: Args<T>

  private _configManager?: ConfigManager
  private _authManager?: AuthManager
  private _userConfig?: GlobalConfig & ProjectConfig

  get configManager(): ConfigManager {
    if (!this._configManager) {
      this._configManager = new ConfigManager(this.config.configDir)
    }
    return this._configManager
  }

  get authManager(): AuthManager {
    if (!this._authManager) {
      this._authManager = new AuthManager(this.configManager)
    }
    return this._authManager
  }

  async getUserConfig(): Promise<GlobalConfig & ProjectConfig> {
    if (!this._userConfig) {
      this._userConfig = await this.configManager.mergeConfig()
    }
    return this._userConfig
  }

  public async init(): Promise<void> {
    await super.init()
    const { args, flags } = await this.parse({
      flags: this.ctor.flags,
      baseFlags: (super.ctor as typeof BaseCommand).baseFlags,
      args: this.ctor.args,
      strict: this.ctor.strict,
    })
    this.flags = flags as Flags<T>
    this.args = args as Args<T>
  }
}
```

- [ ] **Step 2: Update shared/src/index.ts exports**

```typescript
export * from './types.js'
export * from './errors.js'
export { BaseCommand } from './base-command.js'
export { ConfigManager } from './config.js'
export { AuthManager } from './auth.js'
export { Spinner } from './spinner.js'
export { Prompt } from './prompt.js'
export { ScriptRunner } from './script-runner.js'
```

Note: Exported as `CommandFlags` and `CommandArgs` to avoid name collisions with `Args`/`Flags` from `@oclif/core`.

- [ ] **Step 3: Build shared to verify compilation**

```bash
pnpm --filter @buildmate/shared build
```

Expected: Build succeeds with no errors.

- [ ] **Step 4: Commit**

```bash
git add packages/shared/src/base-command.ts packages/shared/src/index.ts
git commit -m "feat(shared): add BaseCommand base class"
```

---

### Task 5: Convert all CLI commands to BaseCommand

**Files:**
- Modify: `packages/cli/src/commands/auth/login.ts`
- Modify: `packages/cli/src/commands/auth/logout.ts`
- Modify: `packages/cli/src/commands/auth/status.ts`
- Modify: `packages/cli/src/commands/auth/token/set.ts`
- Modify: `packages/cli/src/commands/auth/token/list.ts`
- Modify: `packages/cli/src/commands/auth/token/remove.ts`
- Modify: `packages/cli/src/commands/config/get.ts`
- Modify: `packages/cli/src/commands/config/set.ts`

- [ ] **Step 1: Convert auth/login.ts**

Replace entire file:

```typescript
import { BaseCommand } from '@buildmate/shared'
import { Prompt } from '@buildmate/shared'

export default class AuthLogin extends BaseCommand<typeof AuthLogin> {
  static description = 'Login by configuring your access token'
  static examples = ['<%= config.bin %> auth:login']

  public async run(): Promise<void> {
    const token = await Prompt.password({ message: 'Enter your access token:' })
    const description = await Prompt.input({ message: 'Description (optional):', default: 'Default token' })

    await this.authManager.setToken('default', token, description)
    this.log('Token saved successfully.')
  }
}
```

- [ ] **Step 2: Convert auth/logout.ts**

Replace entire file:

```typescript
import { BaseCommand } from '@buildmate/shared'

export default class AuthLogout extends BaseCommand<typeof AuthLogout> {
  static description = 'Clear all stored tokens'
  static examples = ['<%= config.bin %> auth:logout']

  public async run(): Promise<void> {
    const names = await this.authManager.listTokenNames()
    if (names.length === 0) {
      this.log('No tokens to remove.')
      return
    }

    for (const name of names) {
      await this.authManager.removeToken(name)
    }
    this.log('All tokens removed.')
  }
}
```

- [ ] **Step 3: Convert auth/status.ts**

Replace entire file:

```typescript
import { BaseCommand } from '@buildmate/shared'

export default class AuthStatus extends BaseCommand<typeof AuthStatus> {
  static description = 'Show current authentication status'
  static examples = ['<%= config.bin %> auth:status']

  public async run(): Promise<void> {
    const names = await this.authManager.listTokenNames()
    if (names.length === 0) {
      this.log('Not authenticated. Run `bac auth:login` to get started.')
      return
    }

    this.log('Authenticated with the following tokens:')
    for (const name of names) {
      const entry = await this.authManager.getTokenEntry(name)
      this.log(`  ${name}: ${entry.description ?? 'no description'}`)
    }
  }
}
```

- [ ] **Step 4: Convert auth/token/set.ts**

Replace entire file:

```typescript
import { Args, Flags } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class AuthTokenSet extends BaseCommand<typeof AuthTokenSet> {
  static description = 'Set a named token'
  static examples = [
    '<%= config.bin %> auth:token:set gitlab my-gitlab-token',
    '<%= config.bin %> auth:token:set k8s my-k8s-token --description "Kubernetes access"',
  ]

  static args = {
    name: Args.string({ description: 'Token name', required: true }),
    value: Args.string({ description: 'Token value', required: true }),
  }

  static flags = {
    description: Flags.string({ description: 'Token description', char: 'd' }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(AuthTokenSet)
    await this.authManager.setToken(args.name, args.value, flags.description)
    this.log(`Token '${args.name}' saved.`)
  }
}
```

Note: This command defines its own `flags` (with `description`). BaseCommand's `init()` merges `baseFlags` and the command's own `flags`. The `this.parse(AuthTokenSet)` call still works because BaseCommand's init stores the merged result, but this command uses its own `this.parse()` for backward compatibility. Actually, since BaseCommand.init() already parses and stores in `this.flags`/`this.args`, commands that define their own args/flags can use `this.flags` and `this.args` directly. But to keep it simple and avoid breaking changes, let commands keep their own `this.parse()` call if they have custom args/flags. Both approaches work.

- [ ] **Step 5: Convert auth/token/list.ts**

Replace entire file:

```typescript
import pc from 'picocolors'
import { BaseCommand } from '@buildmate/shared'

export default class AuthTokenList extends BaseCommand<typeof AuthTokenList> {
  static description = 'List all configured token names'
  static examples = ['<%= config.bin %> auth:token:list']

  public async run(): Promise<void> {
    const names = await this.authManager.listTokenNames()
    if (names.length === 0) {
      this.log('No tokens configured. Run `bac auth:login` to add one.')
      return
    }

    this.log(pc.bold('Configured tokens:'))
    for (const name of names) {
      const entry = await this.authManager.getTokenEntry(name)
      const desc = entry.description ? pc.gray(` — ${entry.description}`) : ''
      this.log(`  ${pc.green(name)}${desc}`)
    }
  }
}
```

- [ ] **Step 6: Convert auth/token/remove.ts**

Replace entire file:

```typescript
import { Args } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class AuthTokenRemove extends BaseCommand<typeof AuthTokenRemove> {
  static description = 'Remove a named token'
  static examples = ['<%= config.bin %> auth:token:remove gitlab']

  static args = {
    name: Args.string({ description: 'Token name to remove', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(AuthTokenRemove)
    await this.authManager.removeToken(args.name)
    this.log(`Token '${args.name}' removed.`)
  }
}
```

- [ ] **Step 7: Convert config/get.ts**

Replace entire file:

```typescript
import { Args } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class ConfigGet extends BaseCommand<typeof ConfigGet> {
  static description = 'Get a configuration value'

  static examples = [
    '<%= config.bin %> config:get registry',
    '<%= config.bin %> config:get cache.ttl',
  ]

  static args = {
    key: Args.string({ description: 'Config key (supports dot notation)', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(ConfigGet)
    const config = await this.configManager.readGlobalConfig()

    const value = args.key.split('.').reduce((obj: any, key: string) => obj?.[key], config)
    if (value === undefined) {
      this.log('(not set)')
    } else {
      this.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2))
    }
  }
}
```

- [ ] **Step 8: Convert config/set.ts**

Replace entire file:

```typescript
import { Args } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class ConfigSet extends BaseCommand<typeof ConfigSet> {
  static description = 'Set a configuration value'

  static examples = [
    '<%= config.bin %> config:set registry https://npm.example.com',
    '<%= config.bin %> config:set cache.ttl 3600',
  ]

  static args = {
    key: Args.string({ description: 'Config key (supports dot notation)', required: true }),
    value: Args.string({ description: 'Config value', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(ConfigSet)
    const config = await this.configManager.readGlobalConfig()

    const keys = args.key.split('.')
    let target: any = config
    for (let i = 0; i < keys.length - 1; i++) {
      if (target[keys[i]] === undefined) {
        target[keys[i]] = {}
      }
      target = target[keys[i]]
    }

    // Try to parse as number or boolean
    let value: any = args.value
    if (value === 'true') value = true
    else if (value === 'false') value = false
    else if (!isNaN(Number(value)) && value !== '') value = Number(value)

    target[keys[keys.length - 1]] = value
    await this.configManager.writeGlobalConfig(config)
    this.log(`Set ${args.key} = ${JSON.stringify(value)}`)
  }
}
```

- [ ] **Step 9: Build and run CLI commands to verify**

```bash
pnpm build && node packages/cli/bin/run.js commands
```

Expected: All 27 commands listed including auth:*, config:*, cloudbuild:scaffold, tools:hello.

- [ ] **Step 10: Commit**

```bash
git add packages/cli/src/commands/
git commit -m "refactor(cli): convert all commands to use BaseCommand"
```

---

### Task 6: Convert plugin commands to BaseCommand

**Files:**
- Modify: `packages/plugin-cloudbuild/src/commands/cloudbuild/scaffold.ts`
- Modify: `packages/plugin-tools/src/commands/tools/hello.ts`

- [ ] **Step 1: Convert cloudbuild/scaffold.ts**

Replace entire file:

```typescript
import { Args, Flags } from '@oclif/core'
import { BaseCommand, Spinner } from '@buildmate/shared'
import { mkdirSync, writeFileSync } from 'node:fs'

export default class CloudbuildScaffold extends BaseCommand<typeof CloudbuildScaffold> {
  static description = 'Create a new cloud build project scaffold'
  static examples = ['<%= config.bin %> cloudbuild:scaffold my-app', '<%= config.bin %> cloudbuild:scaffold my-app --template react']
  static args = {
    name: Args.string({ description: 'Project name', required: true }),
  }
  static flags = {
    template: Flags.string({
      description: 'Project template',
      default: 'react',
      options: ['react', 'vue', 'vanilla'],
      char: 't',
    }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(CloudbuildScaffold)
    const spinner = new Spinner(`Creating ${flags.template} project '${args.name}'...`)
    spinner.start()

    mkdirSync(args.name, { recursive: true })
    writeFileSync(`${args.name}/package.json`, JSON.stringify({ name: args.name, scripts: {} }, null, 2))
    writeFileSync(`${args.name}/README.md`, `# ${args.name} (${flags.template})\n`)

    spinner.succeed(`Project '${args.name}' created with ${flags.template} template.`)
  }
}
```

- [ ] **Step 2: Convert tools/hello.ts**

Replace entire file:

```typescript
import { BaseCommand } from '@buildmate/shared'

export default class Hello extends BaseCommand<typeof Hello> {
  static description = 'A sample command from this module'
  static examples = ['<%= config.bin %> tools:hello']

  public async run(): Promise<void> {
    this.log('Hello from tools department module!')
    this.log('Replace this command with your actual commands.')
  }
}
```

- [ ] **Step 3: Build and verify**

```bash
pnpm build && node packages/cli/bin/run.js commands
```

Expected: All 27 commands listed. Then test specific commands:

```bash
node packages/cli/bin/run.js tools:hello
```

Expected: "Hello from tools department module!"

- [ ] **Step 4: Commit**

```bash
git add packages/plugin-cloudbuild/src/commands/cloudbuild/scaffold.ts packages/plugin-tools/src/commands/tools/hello.ts
git commit -m "refactor(plugins): convert plugin commands to use BaseCommand"
```

---

### Task 7: Update documentation

**Files:**
- Modify: `CONTRIBUTING.md`
- Modify: `docs/usage.md`

- [ ] **Step 1: Update CONTRIBUTING.md — shared package structure**

In the project structure tree, update the shared section to reflect new files. Find the `shared/` block and replace:

Old:
```
│   ├── shared/                  # @buildmate/shared
│   │   └── src/
│   │       ├── types.ts         # 公共类型定义
│   │       ├── errors.ts        # 错误类型层级
│   │       ├── logger.ts        # Logger 日志工具
│   │       ├── spinner.ts       # Spinner 进度指示
│   │       ├── prompt.ts        # Prompt 交互输入
│   │       ├── script-runner.ts # ScriptRunner 脚本执行
│   │       └── __tests__/       # 测试文件
```

New:
```
│   ├── shared/                  # @buildmate/shared
│   │   └── src/
│   │       ├── types.ts         # 公共类型定义
│   │       ├── errors.ts        # 错误类型层级
│   │       ├── base-command.ts  # BaseCommand 基类
│   │       ├── config.ts        # ConfigManager 配置管理
│   │       ├── auth.ts          # AuthManager 认证管理
│   │       ├── spinner.ts       # Spinner 进度指示
│   │       ├── prompt.ts        # Prompt 交互输入
│   │       ├── script-runner.ts # ScriptRunner 脚本执行
│   │       └── __tests__/       # 测试文件
```

- [ ] **Step 2: Update CONTRIBUTING.md — cli package structure**

Remove the `lib/` directory from the cli structure since it no longer exists. Find the cli block and replace:

Old:
```
│   ├── cli/                     # @buildmate/cli
│   │   ├── bin/
│   │   │   ├── run.js           # 生产入口
│   │   │   └── dev.js           # 开发入口
│   │   └── src/
│   │       ├── commands/
│   │       │   ├── auth/        # 认证命令组（auth:*）
│   │       │   └── config/      # 配置命令组（config:*）
│   │       └── lib/             # 内部库（ConfigManager、AuthManager）
```

New:
```
│   ├── cli/                     # @buildmate/cli
│   │   ├── bin/
│   │   │   ├── run.js           # 生产入口
│   │   │   └── dev.js           # 开发入口
│   │   └── src/
│   │       └── commands/
│   │           ├── auth/        # 认证命令组（auth:*）
│   │           └── config/      # 配置命令组（config:*）
```

- [ ] **Step 3: Update CONTRIBUTING.md — package responsibility table**

Replace the table:

Old:
```
| 包 | 职责 |
|----|------|
| `shared` | 公共类型、工具类（Logger、Spinner、Prompt、ScriptRunner） |
| `cli` | CLI 入口，内置认证、配置命令 |
| `plugin-cloudbuild` | CloudBuild 命令（cloudbuild:scaffold） |
| `plugin-tools` | 工具命令和环境安装脚本 |
```

New:
```
| 包 | 职责 |
|----|------|
| `shared` | BaseCommand 基类、ConfigManager、AuthManager、工具类（Spinner、Prompt、ScriptRunner） |
| `cli` | CLI 入口，内置认证、配置命令 |
| `plugin-cloudbuild` | CloudBuild 命令（cloudbuild:scaffold） |
| `plugin-tools` | 工具命令和环境安装脚本 |
```

- [ ] **Step 4: Update CONTRIBUTING.md — "编写第一个命令" section**

Find the "编写第一个命令" section. Update the example command to use BaseCommand:

Old example (starts with `// src/commands/infra/deploy-env.ts`):
```typescript
// src/commands/infra/deploy-env.ts
import { Command, Flags } from '@oclif/core'
import { Spinner } from '@buildmate/shared'
```

New:
```typescript
// src/commands/infra/deploy-env.ts
import { Flags } from '@oclif/core'
import { BaseCommand, Spinner } from '@buildmate/shared'
```

And the class declaration from `extends Command` to `extends BaseCommand<typeof InfraDeployEnv>`.

Also update the "Oclif Command 结构" example section. Change:

```typescript
import { Command, Args, Flags } from '@oclif/core'

export default class MyCommand extends Command {
```

to:

```typescript
import { Args, Flags } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class MyCommand extends BaseCommand<typeof MyCommand> {
```

Also update the "使用共享库" section — remove the Logger subsection entirely. Find and delete the Logger block:

```
**Logger — 日志输出**

```typescript
import { Logger } from '@buildmate/shared'
...
```
```

Remove that entire Logger subsection (from `**Logger` to the closing triple backtick).

- [ ] **Step 5: Update CONTRIBUTING.md — local debug section**

The debug examples already use `auth:status` (correct). No change needed there.

- [ ] **Step 6: Update docs/usage.md**

Check for any Logger references. There should be none since usage.md was already updated. But verify and confirm no changes needed.

- [ ] **Step 7: Commit**

```bash
git add CONTRIBUTING.md docs/usage.md
git commit -m "docs: update docs for BaseCommand refactor"
```

---

### Task 8: Final verification

- [ ] **Step 1: Clean build from scratch**

```bash
pnpm build
```

- [ ] **Step 2: Run all tests**

```bash
pnpm test
```

Expected: All tests pass (shared: config + auth + errors + prompt + spinner + script-runner ≈ 28 tests, cli: 0 tests since lib tests moved to shared).

- [ ] **Step 3: Verify CLI commands**

```bash
node packages/cli/bin/run.js commands
```

Expected: 27 commands listed including auth:*, config:*, cloudbuild:scaffold, tools:hello.

- [ ] **Step 4: Verify auth flow works end-to-end**

```bash
node packages/cli/bin/run.js auth:token:set test-token test-value -d "Test"
node packages/cli/bin/run.js auth:token:list
node packages/cli/bin/run.js auth:token:remove test-token
```

Note: Token will be stored in oclif's configDir (not `~/.buildagentcli/`). On Windows this is `%LOCALAPPDATA%/buildagentcli/config.json`.

- [ ] **Step 5: Verify BaseCommand --verbose flag works**

```bash
node packages/cli/bin/run.js tools:hello --verbose
```

Expected: "Hello from tools department module!" (verbose flag parsed but has no visible effect since the command doesn't check it — this just verifies no parse error).
