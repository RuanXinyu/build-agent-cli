# Phase 3: 脚本执行引擎与模块管理 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 shared 中实现 ScriptRunner 脚本执行引擎和 ModuleRegistry 模块注册表，在 CLI 中实现 module 管理命令

**Architecture:** ScriptRunner 使用 execa 统一执行 shell/python/node 脚本，支持超时和依赖检查。ModuleRegistry 管理 modules.json 注册表的读写。CLI 的 module 命令利用 @oclif/plugin-plugins 底层能力封装业务层。

**Tech Stack:** execa, @oclif/plugin-plugins, node:fs, node:crypto

**Depends on:** Phase 1 + Phase 2 完成

---

## Task 1: ScriptRunner 脚本执行引擎

**Files:**
- Create: `packages/shared/src/script-runner.ts`
- Create: `packages/shared/src/__tests__/script-runner.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: 编写 ScriptRunner 测试**

```typescript
// packages/shared/src/__tests__/script-runner.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ScriptRunner } from '../script-runner.js'
import { execaNode } from 'execa'

vi.mock('execa', () => ({
  execa: vi.fn().mockResolvedValue({
    stdout: 'ok',
    stderr: '',
    exitCode: 0,
  }),
}))

describe('ScriptRunner', () => {
  let runner: ScriptRunner

  beforeEach(() => {
    runner = new ScriptRunner()
  })

  it('runs a shell script', async () => {
    const result = await runner.run({
      type: 'shell',
      path: '/tmp/test.sh',
      args: ['--flag'],
    })
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe('ok')
  })

  it('runs a python script', async () => {
    const result = await runner.run({
      type: 'python',
      path: '/tmp/test.py',
    })
    expect(result.exitCode).toBe(0)
  })

  it('passes environment variables', async () => {
    const { execa } = await import('execa')
    await runner.run({
      type: 'shell',
      path: '/tmp/test.sh',
      env: { MY_VAR: 'hello' },
    })
    expect(execa).toHaveBeenCalledWith(
      expect.stringContaining('bash'),
      expect.arrayContaining(['/tmp/test.sh']),
      expect.objectContaining({
        env: expect.objectContaining({ MY_VAR: 'hello' }),
      })
    )
  })

  it('throws ScriptError on non-zero exit', async () => {
    const { execa } = await import('execa')
    vi.mocked(execa).mockRejectedValueOnce({
      stdout: 'partial output',
      stderr: 'error message',
      exitCode: 1,
      message: 'Command failed',
    } as any)

    const { ScriptError } = await import('../errors.js')
    await expect(runner.run({
      type: 'shell',
      path: '/tmp/fail.sh',
    })).rejects.toThrow(ScriptError)
  })

  it('throws ScriptError on timeout', async () => {
    const { execa } = await import('execa')
    vi.mocked(execa).mockRejectedValueOnce({
      killed: true,
      signal: 'SIGTERM',
      stderr: '',
      stdout: '',
      exitCode: null,
      message: 'timed out',
    } as any)

    const { ScriptError } = await import('../errors.js')
    await expect(runner.run({
      type: 'shell',
      path: '/tmp/slow.sh',
      timeout: 1000,
    })).rejects.toThrow(ScriptError)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: FAIL — `../script-runner.js` 不存在

- [ ] **Step 3: 编写 script-runner.ts**

```typescript
// packages/shared/src/script-runner.ts
import { execa } from 'execa'
import { ScriptError } from './errors.js'
import type { ScriptOptions, ScriptResult } from './types.js'

const INTERPRETERS: Record<string, string> = {
  shell: 'bash',
  python: 'python3',
}

export class ScriptRunner {
  async run(options: ScriptOptions): Promise<ScriptResult> {
    const { type, path, args = [], env, cwd, timeout } = options

    const command = type === 'node' ? 'node' : INTERPRETERS[type]
    const commandArgs = type === 'node' ? [path, ...args] : [path, ...args]

    try {
      const result = await execa(command, commandArgs, {
        cwd,
        env: { ...process.env, ...env },
        timeout,
        reject: false,
      })

      if (result.exitCode !== 0) {
        throw new ScriptError(
          `Script exited with code ${result.exitCode}`,
          [`Check the script: ${path}`, `stderr: ${result.stderr || '(empty)'}`]
        )
      }

      return {
        exitCode: result.exitCode,
        stdout: result.stdout,
        stderr: result.stderr,
      }
    } catch (err: any) {
      if (err instanceof ScriptError) throw err

      if (err.killed && err.signal === 'SIGTERM') {
        throw new ScriptError(
          `Script timed out after ${timeout}ms`,
          [`Increase timeout or optimize the script: ${path}`]
        )
      }

      throw new ScriptError(
        `Failed to execute script: ${err.message}`,
        [`Check the script path: ${path}`]
      )
    }
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: ScriptRunner 测试全部 PASS

- [ ] **Step 5: 更新 shared/src/index.ts 导出**

在 `packages/shared/src/index.ts` 中添加：

```typescript
export { ScriptRunner } from './script-runner.js'
```

- [ ] **Step 6: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared build
```

- [ ] **Step 7: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/shared/src/script-runner.ts packages/shared/src/__tests__/script-runner.test.ts packages/shared/src/index.ts
git commit -m "feat(shared): add ScriptRunner for shell/python/node execution"
```

---

## Task 2: ModuleRegistry 模块注册表

**Files:**
- Create: `packages/shared/src/module-registry.ts`
- Create: `packages/shared/src/__tests__/module-registry.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: 编写 ModuleRegistry 测试**

```typescript
// packages/shared/src/__tests__/module-registry.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { ModuleRegistry } from '../module-registry.js'

describe('ModuleRegistry', () => {
  let testDir: string
  let registry: ModuleRegistry

  beforeEach(() => {
    testDir = join(tmpdir(), `bac-test-registry-${Date.now()}`)
    mkdirSync(testDir, { recursive: true })
    registry = new ModuleRegistry(testDir)
  })

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true })
  })

  it('starts with empty module list', async () => {
    const modules = await registry.listModules()
    expect(modules).toEqual([])
  })

  it('adds a module', async () => {
    await registry.addModule({
      id: '@buildmate/commands-infra',
      version: '1.0.0',
      source: 'npm',
      installedAt: new Date().toISOString(),
    })

    const modules = await registry.listModules()
    expect(modules).toHaveLength(1)
    expect(modules[0].id).toBe('@buildmate/commands-infra')
  })

  it('gets a module by id', async () => {
    await registry.addModule({
      id: '@buildmate/commands-core',
      version: '1.0.0',
      source: 'builtin',
      installedAt: new Date().toISOString(),
    })

    const mod = await registry.getModule('@buildmate/commands-core')
    expect(mod).toBeDefined()
    expect(mod!.version).toBe('1.0.0')
  })

  it('returns undefined for non-existent module', async () => {
    const mod = await registry.getModule('@buildmate/nonexistent')
    expect(mod).toBeUndefined()
  })

  it('removes a module', async () => {
    await registry.addModule({
      id: '@buildmate/test',
      version: '1.0.0',
      source: 'npm',
      installedAt: new Date().toISOString(),
    })

    await registry.removeModule('@buildmate/test')
    const modules = await registry.listModules()
    expect(modules).toHaveLength(0)
  })

  it('updates a module version', async () => {
    await registry.addModule({
      id: '@buildmate/test',
      version: '1.0.0',
      source: 'npm',
      installedAt: new Date().toISOString(),
    })

    await registry.updateModule('@buildmate/test', { version: '2.0.0' })
    const mod = await registry.getModule('@buildmate/test')
    expect(mod!.version).toBe('2.0.0')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: FAIL — `../module-registry.js` 不存在

- [ ] **Step 3: 编写 module-registry.ts**

```typescript
// packages/shared/src/module-registry.ts
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { ModuleRegistryEntry, ModuleRegistry as ModuleRegistryType } from './types.js'
import { ModuleError } from './errors.js'

const DEFAULT_REGISTRY: ModuleRegistryType = {
  version: 1,
  modules: [],
}

export class ModuleRegistry {
  private filePath: string

  constructor(baseDir: string) {
    const registryDir = join(baseDir, '.buildagentcli')
    mkdirSync(registryDir, { recursive: true })
    this.filePath = join(registryDir, 'modules.json')
  }

  private async read(): Promise<ModuleRegistryType> {
    try {
      const content = await readFile(this.filePath, 'utf-8')
      return JSON.parse(content) as ModuleRegistryType
    } catch {
      return { ...DEFAULT_REGISTRY }
    }
  }

  private async write(data: ModuleRegistryType): Promise<void> {
    await writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf-8')
  }

  async listModules(): Promise<ModuleRegistryEntry[]> {
    const data = await this.read()
    return data.modules
  }

  async getModule(id: string): Promise<ModuleRegistryEntry | undefined> {
    const data = await this.read()
    return data.modules.find(m => m.id === id)
  }

  async addModule(entry: ModuleRegistryEntry): Promise<void> {
    const data = await this.read()
    const existing = data.modules.findIndex(m => m.id === entry.id)
    if (existing >= 0) {
      data.modules[existing] = entry
    } else {
      data.modules.push(entry)
    }
    await this.write(data)
  }

  async removeModule(id: string): Promise<void> {
    const data = await this.read()
    const idx = data.modules.findIndex(m => m.id === id)
    if (idx === -1) {
      throw new ModuleError(`Module '${id}' is not installed`)
    }
    data.modules.splice(idx, 1)
    await this.write(data)
  }

  async updateModule(id: string, updates: Partial<ModuleRegistryEntry>): Promise<void> {
    const data = await this.read()
    const idx = data.modules.findIndex(m => m.id === id)
    if (idx === -1) {
      throw new ModuleError(`Module '${id}' is not installed`)
    }
    data.modules[idx] = { ...data.modules[idx], ...updates }
    await this.write(data)
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: ModuleRegistry 测试全部 PASS

- [ ] **Step 5: 更新 shared/src/index.ts 导出**

在 `packages/shared/src/index.ts` 中添加：

```typescript
export { ModuleRegistry } from './module-registry.js'
```

- [ ] **Step 6: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared build
```

- [ ] **Step 7: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/shared/src/module-registry.ts packages/shared/src/__tests__/module-registry.test.ts packages/shared/src/index.ts
git commit -m "feat(shared): add ModuleRegistry for module tracking"
```

---

## Task 3: module:list 命令

**Files:**
- Create: `packages/cli/src/commands/module/list.ts`

- [ ] **Step 1: 编写 module:list 命令**

```typescript
// packages/cli/src/commands/module/list.ts
import { Command } from '@oclif/core'
import pc from 'picocolors'
import { ModuleRegistry } from '@buildmate/shared'
import { ConfigManager } from '../../lib/config.js'

export default class ModuleList extends Command {
  static description = 'List installed command modules'

  static examples = ['<%= config.bin %> module:list']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const registry = new ModuleRegistry(configManager.getConfigDir())
    const modules = await registry.listModules()

    if (modules.length === 0) {
      this.log('No modules installed.')
      this.log('Run `bac module:install <name>` to install a module.')
      return
    }

    this.log(pc.bold('Installed modules:'))
    this.log('')

    const maxIdLen = Math.max(...modules.map(m => m.id.length))
    for (const mod of modules) {
      const sourceLabel = mod.source === 'builtin'
        ? pc.cyan('(builtin)')
        : pc.yellow(`(${mod.source})`)
      const devLabel = mod.devMode ? pc.red(' [dev]') : ''
      this.log(
        `  ${pc.green(mod.id.padEnd(maxIdLen))}  ${pc.gray(`v${mod.version}`)}  ${sourceLabel}${devLabel}`
      )
    }

    this.log('')
    this.log(pc.gray(`${modules.length} module(s) installed`))
  }
}
```

- [ ] **Step 2: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli build
```

- [ ] **Step 3: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/commands/module/
git commit -m "feat(cli): add module:list command"
```

---

## Task 4: module:install 命令

**Files:**
- Create: `packages/cli/src/commands/module/install.ts`

- [ ] **Step 1: 编写 module:install 命令**

```typescript
// packages/cli/src/commands/module/install.ts
import { Command, Args, Flags } from '@oclif/core'
import { Spinner, ModuleRegistry } from '@buildmate/shared'
import { ConfigManager } from '../../lib/config.js'

export default class ModuleInstall extends Command {
  static description = 'Install a command module'

  static examples = [
    '<%= config.bin %> module:install @buildmate/commands-infra',
    '<%= config.bin %> module:install @buildmate/commands-infra@2.0.0',
    '<%= config.bin %> module:install ./packages/commands-infra',
    '<%= config.bin %> module:install ./packages/commands-infra --dev',
  ]

  static args = {
    name: Args.string({
      description: 'Module name (npm package), local path, or git URL',
      required: true,
    }),
  }

  static flags = {
    dev: Flags.boolean({
      description: 'Install in dev mode (loaded from source, no copy)',
      default: false,
      char: 'd',
    }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(ModuleInstall)
    const configManager = new ConfigManager()
    const registry = new ModuleRegistry(configManager.getConfigDir())

    const spinner = new Spinner(`Installing module ${args.name}...`)
    spinner.start()

    try {
      // Determine source type
      const source = this.resolveSource(args.name)

      if (source === 'local') {
        // For local paths, use oclif plugins:link
        await this.config.runCommand('plugins:link', [args.name])
      } else {
        // For npm/git, use oclif plugins:install
        await this.config.runCommand('plugins:install', [args.name])
      }

      // Register in our module registry
      await registry.addModule({
        id: this.normalizeModuleName(args.name),
        version: '0.0.0', // Will be updated after install
        source,
        installedAt: new Date().toISOString(),
        devMode: flags.dev,
      })

      spinner.succeed(`Module '${args.name}' installed successfully.`)
    } catch (err: any) {
      spinner.fail(`Failed to install module '${args.name}'`)
      this.error(err.message)
    }
  }

  private resolveSource(name: string): 'npm' | 'local' | 'git' {
    if (name.startsWith('./') || name.startsWith('../') || name.startsWith('/')) {
      return 'local'
    }
    if (name.startsWith('git+') || name.startsWith('git://') || name.includes('.git')) {
      return 'git'
    }
    return 'npm'
  }

  private normalizeModuleName(name: string): string {
    // Strip version suffix for registry id
    return name.split('@').slice(0, -1).join('@') || name
  }
}
```

- [ ] **Step 2: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli build
```

- [ ] **Step 3: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/commands/module/install.ts
git commit -m "feat(cli): add module:install command with npm/local/git support"
```

---

## Task 5: module:uninstall 命令

**Files:**
- Create: `packages/cli/src/commands/module/uninstall.ts`

- [ ] **Step 1: 编写 module:uninstall 命令**

```typescript
// packages/cli/src/commands/module/uninstall.ts
import { Command, Args } from '@oclif/core'
import { Spinner, ModuleRegistry } from '@buildmate/shared'
import { ConfigManager } from '../../lib/config.js'

export default class ModuleUninstall extends Command {
  static description = 'Uninstall a command module'

  static examples = ['<%= config.bin %> module:uninstall @buildmate/commands-infra']

  static args = {
    name: Args.string({
      description: 'Module name to uninstall',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(ModuleUninstall)
    const configManager = new ConfigManager()
    const registry = new ModuleRegistry(configManager.getConfigDir())

    const module = await registry.getModule(args.name)
    if (!module) {
      this.error(`Module '${args.name}' is not installed.`)
      return
    }

    const spinner = new Spinner(`Uninstalling module ${args.name}...`)
    spinner.start()

    try {
      if (module.source === 'local' || module.devMode) {
        await this.config.runCommand('plugins:uninstall', [args.name])
      } else {
        await this.config.runCommand('plugins:uninstall', [args.name])
      }

      await registry.removeModule(args.name)

      spinner.succeed(`Module '${args.name}' uninstalled.`)
    } catch (err: any) {
      spinner.fail(`Failed to uninstall module '${args.name}'`)
      this.error(err.message)
    }
  }
}
```

- [ ] **Step 2: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli build
```

- [ ] **Step 3: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/commands/module/uninstall.ts
git commit -m "feat(cli): add module:uninstall command"
```

---

## Task 6: update 命令

**Files:**
- Create: `packages/cli/src/commands/update.ts`

- [ ] **Step 1: 编写 update 命令**

```typescript
// packages/cli/src/commands/update.ts
import { Command } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class Update extends Command {
  static description = 'Update the CLI and all installed modules'

  static examples = ['<%= config.bin %> update']

  public async run(): Promise<void> {
    const spinner = new Spinner('Checking for updates...')
    spinner.start()

    try {
      await this.config.runCommand('plugins:update', [])

      spinner.succeed('All modules are up to date.')
    } catch (err: any) {
      spinner.fail('Update failed')
      this.error(err.message)
    }
  }
}
```

- [ ] **Step 2: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli build
```

- [ ] **Step 3: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/commands/update.ts
git commit -m "feat(cli): add update command"
```

---

## Task 7: 全量构建与测试验证

- [ ] **Step 1: 全量构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm build
```

Expected: shared + cli 构建成功

- [ ] **Step 2: 全量测试**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm test
```

Expected: 所有测试通过

- [ ] **Step 3: 手动验证 help**

```bash
node packages/cli/bin/run.js help
```

Expected: 显示 auth, config, module, update 命令

- [ ] **Step 4: Phase 3 完成**

此时脚本执行引擎和模块管理命令已就绪，可以进入 Phase 4 创建命令插件。
