# Phase 2: 核心 CLI 包与基础命令 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 创建 `@buildmate/cli` 核心包，包含 Oclif 入口、配置管理、Token 鉴权和基础命令

**Architecture:** 核心 CLI 包使用 Oclif v4 框架，ESM 模式。通过 pnpm workspace 依赖 `@buildmate/shared`。bin 目录提供 `buildagentcli` 和 `bac` 两个入口。lib 目录包含 ConfigManager 和 AuthManager 两个核心服务，被 commands 和 hooks 调用。

**Tech Stack:** @oclif/core v4, @oclif/plugin-help, @oclif/plugin-plugins, tsup, vitest

**Depends on:** Phase 1 完成（`@buildmate/shared` 可用）

---

## Task 1: 创建 @buildmate/cli 包骨架

**Files:**
- Create: `packages/cli/package.json`
- Create: `packages/cli/tsconfig.json`
- Create: `packages/cli/tsup.config.ts`
- Create: `packages/cli/vitest.config.ts`
- Create: `packages/cli/bin/run.js`
- Create: `packages/cli/bin/dev.js`
- Create: `packages/cli/src/index.ts`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "@buildmate/cli",
  "version": "0.1.0",
  "description": "BuildAgent CLI - Enterprise internal toolchain platform",
  "type": "module",
  "bin": {
    "buildagentcli": "./bin/run.js",
    "bac": "./bin/run.js"
  },
  "files": [
    "/bin",
    "/dist",
    "/oclif.manifest.json"
  ],
  "scripts": {
    "build": "tsup",
    "dev": "bin/dev.js",
    "test": "vitest run",
    "test:watch": "vitest",
    "clean": "rimraf dist oclif.manifest.json",
    "manifest": "oclif manifest"
  },
  "dependencies": {
    "@oclif/core": "^4",
    "@oclif/plugin-help": "^6",
    "@oclif/plugin-plugins": "^5",
    "@buildmate/shared": "workspace:*"
  },
  "devDependencies": {
    "@oclif/test": "^4",
    "rimraf": "^6.0.0",
    "tsup": "^8.0.0",
    "typescript": "^5.7.0",
    "vitest": "^3.0.0"
  },
  "oclif": {
    "bin": "buildagentcli",
    "dirname": "buildagentcli",
    "commands": "./dist/commands",
    "topicSeparator": ":",
    "plugins": [
      "@oclif/plugin-help",
      "@oclif/plugin-plugins"
    ],
    "topics": {
      "auth": { "description": "Authentication and token management" },
      "config": { "description": "Configuration management" },
      "module": { "description": "Install and manage command modules" }
    },
    "hooks": {},
    "scope": "buildmate",
    "pluginPrefix": "commands"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
```

- [ ] **Step 2: 创建 tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: 创建 tsup.config.ts**

```typescript
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/commands/**/*.ts', 'src/hooks/**/*.ts'],
  outDir: 'dist',
  format: ['esm'],
  dts: false,
  clean: true,
  sourcemap: true,
  splitting: true,
})
```

- [ ] **Step 4: 创建 vitest.config.ts**

```typescript
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    disableConsoleIntercept: true,
  },
})
```

- [ ] **Step 5: 创建 bin/run.js**

```javascript
#!/usr/bin/env node

import {execute} from '@oclif/core'

await execute({dir: import.meta.url})
```

- [ ] **Step 6: 创建 bin/dev.js**

```javascript
#!/usr/bin/env node

import {execute} from '@oclif/core'

await execute({development: true, dir: import.meta.url})
```

- [ ] **Step 7: 创建 src/index.ts**

```typescript
export {run} from '@oclif/core'
```

- [ ] **Step 8: 安装依赖并构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm install
pnpm --filter @buildmate/cli build
```

Expected: 构建成功

- [ ] **Step 9: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/
git commit -m "feat(cli): initialize CLI package skeleton with oclif"
```

---

## Task 2: ConfigManager 配置管理

**Files:**
- Create: `packages/cli/src/lib/config.ts`
- Create: `packages/cli/src/__tests__/lib/config.test.ts`

- [ ] **Step 1: 编写 ConfigManager 测试**

```typescript
// packages/cli/src/__tests__/lib/config.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { ConfigManager } from '../../lib/config.js'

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
    const configDir = join(testDir, '.buildagentcli')
    expect(existsSync(configDir)).toBe(true)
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

- [ ] **Step 2: 运行测试确认失败**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli test
```

Expected: FAIL — `../../lib/config.js` 不存在

- [ ] **Step 3: 编写 config.ts**

```typescript
// packages/cli/src/lib/config.ts
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import type { GlobalConfig, ProjectConfig } from '@buildmate/shared'

export class ConfigManager {
  private configDir: string

  constructor(baseDir?: string) {
    this.configDir = baseDir
      ? join(baseDir, '.buildagentcli')
      : join(homedir(), '.buildagentcli')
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

// 需要在顶层导入 mkdirSync
import { mkdirSync } from 'node:fs'
```

注意：上面有重复 import，实际文件应该合并 import。正确版本如下：

```typescript
// packages/cli/src/lib/config.ts
import { readFile, writeFile, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import type { GlobalConfig, ProjectConfig } from '@buildmate/shared'

export class ConfigManager {
  private configDir: string

  constructor(baseDir?: string) {
    this.configDir = baseDir
      ? join(baseDir, '.buildagentcli')
      : join(homedir(), '.buildagentcli')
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

- [ ] **Step 4: 运行测试确认通过**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli test
```

Expected: 5 tests PASS

- [ ] **Step 5: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/lib/config.ts packages/cli/src/__tests__/lib/config.test.ts
git commit -m "feat(cli): add ConfigManager with global/project config support"
```

---

## Task 3: AuthManager Token 管理

**Files:**
- Create: `packages/cli/src/lib/auth.ts`
- Create: `packages/cli/src/__tests__/lib/auth.test.ts`

- [ ] **Step 1: 编写 AuthManager 测试**

```typescript
// packages/cli/src/__tests__/lib/auth.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { AuthManager } from '../../lib/auth.js'
import { ConfigManager } from '../../lib/config.js'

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

- [ ] **Step 2: 运行测试确认失败**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli test
```

Expected: FAIL — `../../lib/auth.js` 不存在

- [ ] **Step 3: 编写 auth.ts**

```typescript
// packages/cli/src/lib/auth.ts
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { hostname } from 'node:os'
import { AuthError, type TokenEntry, type AuthConfig } from '@buildmate/shared'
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

- [ ] **Step 4: 运行测试确认通过**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli test
```

Expected: 所有 auth 测试 PASS

- [ ] **Step 5: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/lib/auth.ts packages/cli/src/__tests__/lib/auth.test.ts
git commit -m "feat(cli): add AuthManager with encrypted token storage"
```

---

## Task 4: auth 命令组

**Files:**
- Create: `packages/cli/src/commands/auth/login.ts`
- Create: `packages/cli/src/commands/auth/logout.ts`
- Create: `packages/cli/src/commands/auth/status.ts`
- Create: `packages/cli/src/commands/auth/token/set.ts`
- Create: `packages/cli/src/commands/auth/token/list.ts`
- Create: `packages/cli/src/commands/auth/token/remove.ts`

- [ ] **Step 1: 编写 auth:login 命令**

```typescript
// packages/cli/src/commands/auth/login.ts
import { Command } from '@oclif/core'
import { Prompt } from '@buildmate/shared'
import { AuthManager } from '../../lib/auth.js'
import { ConfigManager } from '../../lib/config.js'

export default class AuthLogin extends Command {
  static description = 'Login by configuring your access token'

  static examples = ['<%= config.bin %> auth:login']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    const token = await Prompt.password({
      message: 'Enter your access token:',
    })

    const description = await Prompt.input({
      message: 'Description (optional):',
      default: 'Default token',
    })

    await authManager.setToken('default', token, description)
    this.log('Token saved successfully.')
  }
}
```

- [ ] **Step 2: 编写 auth:logout 命令**

```typescript
// packages/cli/src/commands/auth/logout.ts
import { Command } from '@oclif/core'
import { AuthManager } from '../../lib/auth.js'
import { ConfigManager } from '../../lib/config.js'

export default class AuthLogout extends Command {
  static description = 'Clear all stored tokens'

  static examples = ['<%= config.bin %> auth:logout']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    const names = await authManager.listTokenNames()
    if (names.length === 0) {
      this.log('No tokens to remove.')
      return
    }

    for (const name of names) {
      await authManager.removeToken(name)
    }
    this.log('All tokens removed.')
  }
}
```

- [ ] **Step 3: 编写 auth:status 命令**

```typescript
// packages/cli/src/commands/auth/status.ts
import { Command } from '@oclif/core'
import { AuthManager } from '../../lib/auth.js'
import { ConfigManager } from '../../lib/config.js'

export default class AuthStatus extends Command {
  static description = 'Show current authentication status'

  static examples = ['<%= config.bin %> auth:status']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    const names = await authManager.listTokenNames()
    if (names.length === 0) {
      this.log('Not authenticated. Run `bac auth:login` to get started.')
      return
    }

    this.log('Authenticated with the following tokens:')
    for (const name of names) {
      const entry = await authManager.getTokenEntry(name)
      this.log(`  ${name}: ${entry.description ?? 'no description'}`)
    }
  }
}
```

- [ ] **Step 4: 编写 auth:token:set 命令**

```typescript
// packages/cli/src/commands/auth/token/set.ts
import { Command, Args, Flags } from '@oclif/core'
import { AuthManager } from '../../../lib/auth.js'
import { ConfigManager } from '../../../lib/config.js'

export default class AuthTokenSet extends Command {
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
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    await authManager.setToken(args.name, args.value, flags.description)
    this.log(`Token '${args.name}' saved.`)
  }
}
```

- [ ] **Step 5: 编写 auth:token:list 命令**

```typescript
// packages/cli/src/commands/auth/token/list.ts
import { Command } from '@oclif/core'
import pc from 'picocolors'
import { AuthManager } from '../../../lib/auth.js'
import { ConfigManager } from '../../../lib/config.js'

export default class AuthTokenList extends Command {
  static description = 'List all configured token names'

  static examples = ['<%= config.bin %> auth:token:list']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    const names = await authManager.listTokenNames()
    if (names.length === 0) {
      this.log('No tokens configured. Run `bac auth:login` to add one.')
      return
    }

    this.log(pc.bold('Configured tokens:'))
    for (const name of names) {
      const entry = await authManager.getTokenEntry(name)
      const desc = entry.description ? pc.gray(` — ${entry.description}`) : ''
      this.log(`  ${pc.green(name)}${desc}`)
    }
  }
}
```

- [ ] **Step 6: 编写 auth:token:remove 命令**

```typescript
// packages/cli/src/commands/auth/token/remove.ts
import { Command, Args } from '@oclif/core'
import { AuthManager } from '../../../lib/auth.js'
import { ConfigManager } from '../../../lib/config.js'

export default class AuthTokenRemove extends Command {
  static description = 'Remove a named token'

  static examples = ['<%= config.bin %> auth:token:remove gitlab']

  static args = {
    name: Args.string({ description: 'Token name to remove', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(AuthTokenRemove)
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    await authManager.removeToken(args.name)
    this.log(`Token '${args.name}' removed.`)
  }
}
```

- [ ] **Step 7: 更新 CLI package.json 的 topics**

在 `packages/cli/package.json` 的 `oclif.topics` 中补充 `auth:token`：

```json
{
  "topics": {
    "auth": { "description": "Authentication and token management" },
    "auth:token": { "description": "Manage named API tokens" },
    "config": { "description": "Configuration management" },
    "module": { "description": "Install and manage command modules" }
  }
}
```

- [ ] **Step 8: 构建并验证命令注册**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli build
node packages/cli/bin/run.js help auth
```

Expected: 显示 auth 相关命令列表

- [ ] **Step 9: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/commands/auth/ packages/cli/package.json
git commit -m "feat(cli): add auth command group (login/logout/status/token)"
```

---

## Task 5: config 命令组

**Files:**
- Create: `packages/cli/src/commands/config/get.ts`
- Create: `packages/cli/src/commands/config/set.ts`

- [ ] **Step 1: 编写 config:get 命令**

```typescript
// packages/cli/src/commands/config/get.ts
import { Command, Args } from '@oclif/core'
import { ConfigManager } from '../../lib/config.js'

export default class ConfigGet extends Command {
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
    const configManager = new ConfigManager()
    const config = await configManager.readGlobalConfig()

    const value = args.key.split('.').reduce((obj: any, key: string) => obj?.[key], config)
    if (value === undefined) {
      this.log('(not set)')
    } else {
      this.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2))
    }
  }
}
```

- [ ] **Step 2: 编写 config:set 命令**

```typescript
// packages/cli/src/commands/config/set.ts
import { Command, Args } from '@oclif/core'
import { ConfigManager } from '../../lib/config.js'

export default class ConfigSet extends Command {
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
    const configManager = new ConfigManager()
    const config = await configManager.readGlobalConfig()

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
    await configManager.writeGlobalConfig(config)
    this.log(`Set ${args.key} = ${JSON.stringify(value)}`)
  }
}
```

- [ ] **Step 3: 构建并验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli build
node packages/cli/bin/run.js help config
```

Expected: 显示 config 命令列表

- [ ] **Step 4: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/commands/config/
git commit -m "feat(cli): add config:get and config:set commands"
```

---

## Task 6: 全量构建验证与 CLI 手动测试

**Files:**
- Verify all commands work via CLI

- [ ] **Step 1: 全量构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm build
```

Expected: shared + cli 构建成功

- [ ] **Step 2: 运行所有测试**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm test
```

Expected: 所有测试通过

- [ ] **Step 3: 手动验证 help 命令**

```bash
node packages/cli/bin/run.js help
```

Expected: 显示所有可用命令（auth, config 系列）

- [ ] **Step 4: 手动验证 auth 流程**

```bash
node packages/cli/bin/run.js auth:token:set test-token my-secret --description "Test token"
node packages/cli/bin/run.js auth:token:list
node packages/cli/bin/run.js auth:status
node packages/cli/bin/run.js auth:token:remove test-token
```

Expected: token 设置、列表、状态、删除均正常

- [ ] **Step 5: 手动验证 config 流程**

```bash
node packages/cli/bin/run.js config:set registry https://npm.example.com
node packages/cli/bin/run.js config:get registry
node packages/cli/bin/run.js config:set cache.ttl 3600
node packages/cli/bin/run.js config:get cache.ttl
```

Expected: 配置读写正常

- [ ] **Step 6: Phase 2 完成**

此时 CLI 核心包已可用，包含 auth 和 config 命令。可以进入 Phase 3 构建脚本执行引擎和模块管理。
