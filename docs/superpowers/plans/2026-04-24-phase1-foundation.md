# Phase 1: 基础设施与共享库 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 搭建 pnpm monorepo 基础结构和 `@buildmate/shared` 共享工具库

**Architecture:** pnpm workspace monorepo，所有包放在 `packages/` 下。共享库提供类型定义、错误体系、日志、Spinner、交互提示等基础设施，被所有其他包依赖。

**Tech Stack:** TypeScript (ESM), pnpm workspace, tsup, vitest, picocolors, ora, @inquirer/prompts

---

## Task 1: 初始化 Monorepo 根配置

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.npmrc`

- [ ] **Step 1: 创建根 package.json**

```json
{
  "name": "build-agent-cli",
  "private": true,
  "type": "module",
  "engines": {
    "node": ">=18.0.0"
  },
  "scripts": {
    "build": "pnpm -r run build",
    "test": "pnpm -r run test",
    "clean": "pnpm -r run clean"
  },
  "pnpm": {
    "overrides": {}
  }
}
```

- [ ] **Step 2: 创建 pnpm-workspace.yaml**

```yaml
packages:
  - 'packages/*'
```

- [ ] **Step 3: 创建 tsconfig.base.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "strict": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true
  }
}
```

- [ ] **Step 4: 创建 .gitignore**

```
node_modules/
dist/
*.tsbuildinfo
.turbo/
.DS_Store
.env
.env.local
oclif.manifest.json
```

- [ ] **Step 5: 创建 .npmrc**

```
shamefully-hoist=true
strict-peer-dependencies=false
```

- [ ] **Step 6: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add package.json pnpm-workspace.yaml tsconfig.base.json .gitignore .npmrc
git commit -m "chore: initialize monorepo root config"
```

---

## Task 2: 创建 @buildmate/shared 包骨架

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/tsup.config.ts`
- Create: `packages/shared/vitest.config.ts`
- Create: `packages/shared/src/index.ts`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "@buildmate/shared",
  "version": "0.1.0",
  "description": "Shared utilities for BuildAgent CLI",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "files": [
    "/dist"
  ],
  "scripts": {
    "build": "tsup",
    "dev": "tsup --watch",
    "test": "vitest run",
    "test:watch": "vitest",
    "clean": "rimraf dist"
  },
  "dependencies": {
    "@inquirer/prompts": "^7.0.0",
    "execa": "^9.0.0",
    "ora": "^8.0.0",
    "picocolors": "^1.1.0"
  },
  "devDependencies": {
    "rimraf": "^6.0.0",
    "tsup": "^8.0.0",
    "typescript": "^5.7.0",
    "vitest": "^3.0.0"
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
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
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

- [ ] **Step 5: 创建 src/index.ts（空桶导出，后续逐步填充）**

```typescript
// @buildmate/shared
// 所有公共 API 通过此文件导出
```

- [ ] **Step 6: 安装依赖**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm install
```

- [ ] **Step 7: 验证构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared build
```

Expected: 构建成功，`packages/shared/dist/index.js` 生成

- [ ] **Step 8: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/shared/
git commit -m "feat(shared): initialize shared package skeleton"
```

---

## Task 3: 共享类型定义

**Files:**
- Create: `packages/shared/src/types.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: 编写 types.ts**

```typescript
// ===== 脚本执行相关类型 =====

export type ScriptType = 'node' | 'shell' | 'python'

export interface ScriptOptions {
  type: ScriptType
  path: string
  args?: string[]
  env?: Record<string, string>
  cwd?: string
  timeout?: number
}

export interface ScriptResult {
  exitCode: number
  stdout: string
  stderr: string
}

// ===== 模块管理相关类型 =====

export type ModuleSource = 'builtin' | 'npm' | 'local' | 'git'

export interface ModuleMeta {
  id: string
  name: string
  department: string
  version: string
  description: string
  topics: string[]
  scripts?: {
    builtin?: string[]
    remote?: string[]
  }
  dependencies?: {
    python?: string
    shell?: string
  }
}

export interface ModuleRegistryEntry {
  id: string
  version: string
  source: ModuleSource
  installedAt: string
  devMode?: boolean
}

export interface ModuleRegistry {
  version: number
  modules: ModuleRegistryEntry[]
}

// ===== 鉴权相关类型 =====

export interface TokenEntry {
  value: string
  createdAt: string
  description?: string
}

export interface AuthConfig {
  tokens: Record<string, TokenEntry>
}

// ===== 配置相关类型 =====

export interface GlobalConfig {
  registry?: string
  auth?: AuthConfig
  cache?: {
    ttl?: number
    directory?: string
  }
}

export interface ProjectConfig {
  defaults?: Record<string, Record<string, unknown>>
  modules?: Record<string, Record<string, unknown>>
}
```

- [ ] **Step 2: 更新 index.ts**

```typescript
export * from './types.js'
```

- [ ] **Step 3: 验证构建和类型检查**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared build
```

Expected: 构建成功，类型声明文件生成

- [ ] **Step 4: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/shared/src/types.ts packages/shared/src/index.ts
git commit -m "feat(shared): add shared type definitions"
```

---

## Task 4: 错误类型体系

**Files:**
- Create: `packages/shared/src/errors.ts`
- Create: `packages/shared/src/__tests__/errors.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: 编写错误测试**

```typescript
// packages/shared/src/__tests__/errors.test.ts
import { describe, it, expect } from 'vitest'
import {
  BuildAgentError,
  AuthError,
  ModuleError,
  ScriptError,
  ConfigError,
} from '../errors.js'

describe('BuildAgentError', () => {
  it('creates error with all properties', () => {
    const err = new BuildAgentError('something failed', 'TEST_ERROR', 1, ['try again'])
    expect(err.message).toBe('something failed')
    expect(err.code).toBe('TEST_ERROR')
    expect(err.exitCode).toBe(1)
    expect(err.suggestions).toEqual(['try again'])
    expect(err).toBeInstanceOf(Error)
    expect(err).toBeInstanceOf(BuildAgentError)
  })

  it('creates error without suggestions', () => {
    const err = new BuildAgentError('fail', 'ERR', 1)
    expect(err.suggestions).toBeUndefined()
  })
})

describe('AuthError', () => {
  it('creates auth error with correct defaults', () => {
    const err = new AuthError('login failed')
    expect(err.code).toBe('AUTH_ERROR')
    expect(err.exitCode).toBe(10)
    expect(err).toBeInstanceOf(BuildAgentError)
  })
})

describe('ModuleError', () => {
  it('creates module error with correct defaults', () => {
    const err = new ModuleError('module not found')
    expect(err.code).toBe('MODULE_ERROR')
    expect(err.exitCode).toBe(20)
    expect(err).toBeInstanceOf(BuildAgentError)
  })
})

describe('ScriptError', () => {
  it('creates script error with correct defaults', () => {
    const err = new ScriptError('script failed')
    expect(err.code).toBe('SCRIPT_ERROR')
    expect(err.exitCode).toBe(30)
    expect(err).toBeInstanceOf(BuildAgentError)
  })
})

describe('ConfigError', () => {
  it('creates config error with correct defaults', () => {
    const err = new ConfigError('invalid config')
    expect(err.code).toBe('CONFIG_ERROR')
    expect(err.exitCode).toBe(40)
    expect(err).toBeInstanceOf(BuildAgentError)
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: FAIL — `../errors.js` 不存在

- [ ] **Step 3: 编写 errors.ts**

```typescript
export class BuildAgentError extends Error {
  public readonly code: string
  public readonly exitCode: number
  public readonly suggestions?: string[]

  constructor(message: string, code: string, exitCode: number, suggestions?: string[]) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.exitCode = exitCode
    this.suggestions = suggestions
  }
}

export class AuthError extends BuildAgentError {
  constructor(message: string, suggestions?: string[]) {
    super(message, 'AUTH_ERROR', 10, suggestions)
  }
}

export class ModuleError extends BuildAgentError {
  constructor(message: string, suggestions?: string[]) {
    super(message, 'MODULE_ERROR', 20, suggestions)
  }
}

export class ScriptError extends BuildAgentError {
  constructor(message: string, suggestions?: string[]) {
    super(message, 'SCRIPT_ERROR', 30, suggestions)
  }
}

export class ConfigError extends BuildAgentError {
  constructor(message: string, suggestions?: string[]) {
    super(message, 'CONFIG_ERROR', 40, suggestions)
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: 6 tests PASS

- [ ] **Step 5: 更新 index.ts 导出**

在 `packages/shared/src/index.ts` 中添加：

```typescript
export * from './types.js'
export * from './errors.js'
```

- [ ] **Step 6: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared build
```

Expected: 构建成功

- [ ] **Step 7: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/shared/src/errors.ts packages/shared/src/__tests__/errors.test.ts packages/shared/src/index.ts
git commit -m "feat(shared): add error type hierarchy with tests"
```

---

## Task 5: Logger 日志封装

**Files:**
- Create: `packages/shared/src/logger.ts`
- Create: `packages/shared/src/__tests__/logger.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: 编写 Logger 测试**

```typescript
// packages/shared/src/__tests__/logger.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Logger } from '../logger.js'

describe('Logger', () => {
  let logger: Logger
  let stdoutSpy: ReturnType<typeof vi.spyOn>
  let stderrSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    logger = new Logger()
    stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
    stderrSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
  })

  it('info prints message', () => {
    logger.info('hello')
    expect(stdoutSpy).toHaveBeenCalled()
    const output = stdoutSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('hello')
  })

  it('success prints message', () => {
    logger.success('done')
    expect(stdoutSpy).toHaveBeenCalled()
    const output = stdoutSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('done')
  })

  it('warn prints message', () => {
    logger.warn('caution')
    expect(stderrSpy).toHaveBeenCalled()
    const output = stderrSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('caution')
  })

  it('error prints message', () => {
    logger.error('failed')
    expect(stderrSpy).toHaveBeenCalled()
    const output = stderrSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('failed')
  })

  it('debug does not print by default', () => {
    logger.debug('hidden')
    expect(stdoutSpy).not.toHaveBeenCalled()
    expect(stderrSpy).not.toHaveBeenCalled()
  })

  it('debug prints when verbose is enabled', () => {
    const verboseLogger = new Logger({ verbose: true })
    verboseLogger.debug('visible')
    expect(stdoutSpy).toHaveBeenCalled()
    const output = stdoutSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('visible')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test -- --reporter=verbose
```

Expected: FAIL — `../logger.js` 不存在

- [ ] **Step 3: 编写 logger.ts**

```typescript
import pc from 'picocolors'

export interface LoggerOptions {
  verbose?: boolean
}

export class Logger {
  private verbose: boolean

  constructor(options: LoggerOptions = {}) {
    this.verbose = options.verbose ?? false
  }

  info(message: string): void {
    process.stdout.write(`${message}\n`)
  }

  success(message: string): void {
    process.stdout.write(`${pc.green(message)}\n`)
  }

  warn(message: string): void {
    process.stderr.write(`${pc.yellow(message)}\n`)
  }

  error(message: string): void {
    process.stderr.write(`${pc.red(message)}\n`)
  }

  debug(message: string): void {
    if (this.verbose) {
      process.stdout.write(`${pc.gray(message)}\n`)
    }
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: 6 tests PASS

- [ ] **Step 5: 更新 index.ts 导出**

在 `packages/shared/src/index.ts` 中添加 `Logger`:

```typescript
export * from './types.js'
export * from './errors.js'
export { Logger } from './logger.js'
export type { LoggerOptions } from './logger.js'
```

- [ ] **Step 6: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared build
```

- [ ] **Step 7: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/shared/src/logger.ts packages/shared/src/__tests__/logger.test.ts packages/shared/src/index.ts
git commit -m "feat(shared): add Logger with picocolors styling and verbose mode"
```

---

## Task 6: Spinner 进度封装

**Files:**
- Create: `packages/shared/src/spinner.ts`
- Create: `packages/shared/src/__tests__/spinner.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: 编写 Spinner 测试**

```typescript
// packages/shared/src/__tests__/spinner.test.ts
import { describe, it, expect, vi } from 'vitest'
import { Spinner } from '../spinner.js'

describe('Spinner', () => {
  it('creates spinner with text', () => {
    const spinner = new Spinner('loading...')
    expect(spinner).toBeDefined()
  })

  it('start returns spinner for chaining', () => {
    const spinner = new Spinner('loading...')
    const result = spinner.start()
    expect(result).toBe(spinner)
    spinner.stop()
  })

  it('succeed calls stop with success', () => {
    const spinner = new Spinner('loading...')
    spinner.start()
    // 不抛出异常即为通过
    spinner.succeed('done')
  })

  it('fail calls stop with failure', () => {
    const spinner = new Spinner('loading...')
    spinner.start()
    spinner.fail('error')
  })

  it('warn calls stop with warning', () => {
    const spinner = new Spinner('loading...')
    spinner.start()
    spinner.warn('caution')
  })

  it('updateText changes spinner text', () => {
    const spinner = new Spinner('old')
    spinner.start()
    spinner.updateText('new')
    spinner.stop()
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: FAIL — `../spinner.js` 不存在

- [ ] **Step 3: 编写 spinner.ts**

```typescript
import ora from 'ora'
import type { Ora } from 'ora'

export class Spinner {
  private ora: Ora
  private active: boolean = false

  constructor(text: string) {
    this.ora = ora({ text, discardStdin: false })
  }

  start(text?: string): this {
    if (text) this.ora.text = text
    this.ora.start()
    this.active = true
    return this
  }

  stop(): this {
    this.ora.stop()
    this.active = false
    return this
  }

  succeed(text?: string): this {
    this.ora.succeed(text)
    this.active = false
    return this
  }

  fail(text?: string): this {
    this.ora.fail(text)
    this.active = false
    return this
  }

  warn(text?: string): this {
    this.ora.warn(text)
    this.active = false
    return this
  }

  info(text?: string): this {
    this.ora.info(text)
    this.active = false
    return this
  }

  updateText(text: string): this {
    this.ora.text = text
    return this
  }

  isActive(): boolean {
    return this.active
  }
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: PASS

- [ ] **Step 5: 更新 index.ts 导出**

在 `packages/shared/src/index.ts` 中添加：

```typescript
export { Spinner } from './spinner.js'
```

- [ ] **Step 6: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared build
```

- [ ] **Step 7: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/shared/src/spinner.ts packages/shared/src/__tests__/spinner.test.ts packages/shared/src/index.ts
git commit -m "feat(shared): add Spinner wrapper around ora"
```

---

## Task 7: Prompt 交互提示封装

**Files:**
- Create: `packages/shared/src/prompt.ts`
- Create: `packages/shared/src/__tests__/prompt.test.ts`
- Modify: `packages/shared/src/index.ts`

- [ ] **Step 1: 编写 Prompt 测试**

```typescript
// packages/shared/src/__tests__/prompt.test.ts
import { describe, it, expect, vi } from 'vitest'
import { Prompt } from '../prompt.js'

// mock @inquirer/prompts
vi.mock('@inquirer/prompts', () => ({
  input: vi.fn().mockResolvedValue('test-input'),
  confirm: vi.fn().mockResolvedValue(true),
  select: vi.fn().mockResolvedValue('option-a'),
  password: vi.fn().mockResolvedValue('secret'),
}))

describe('Prompt', () => {
  it('input calls inquirer input', async () => {
    const result = await Prompt.input({ message: 'name?' })
    expect(result).toBe('test-input')
  })

  it('confirm calls inquirer confirm', async () => {
    const result = await Prompt.confirm({ message: 'yes?' })
    expect(result).toBe(true)
  })

  it('select calls inquirer select', async () => {
    const result = await Prompt.select({
      message: 'pick one',
      choices: [
        { name: 'A', value: 'option-a' },
        { name: 'B', value: 'option-b' },
      ],
    })
    expect(result).toBe('option-a')
  })

  it('password calls inquirer password', async () => {
    const result = await Prompt.password({ message: 'token?' })
    expect(result).toBe('secret')
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: FAIL — `../prompt.js` 不存在

- [ ] **Step 3: 编写 prompt.ts**

```typescript
import { input, confirm, select, password } from '@inquirer/prompts'
import type { CheckboxOptions, ConfirmOptions, InputOptions, PasswordOptions, SelectOptions } from '@inquirer/prompts'

export const Prompt = {
  input(options: InputOptions): Promise<string> {
    return input(options)
  },

  confirm(options: ConfirmOptions): Promise<boolean> {
    return confirm(options)
  },

  select<T>(options: SelectOptions<T>): Promise<T> {
    return select(options) as Promise<T>
  },

  password(options: PasswordOptions): Promise<string> {
    return password(options)
  },
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared test
```

Expected: 4 tests PASS

- [ ] **Step 5: 更新 index.ts 导出**

在 `packages/shared/src/index.ts` 中添加：

```typescript
export { Prompt } from './prompt.js'
```

- [ ] **Step 6: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/shared build
```

- [ ] **Step 7: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/shared/src/prompt.ts packages/shared/src/__tests__/prompt.test.ts packages/shared/src/index.ts
git commit -m "feat(shared): add Prompt wrapper around inquirer"
```

---

## Task 8: 全量构建验证和最终提交

**Files:**
- Verify all packages build and test correctly

- [ ] **Step 1: 全量构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm build
```

Expected: `@buildmate/shared` 构建成功

- [ ] **Step 2: 全量测试**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm test
```

Expected: 所有测试通过（errors 6个, logger 6个, spinner 6个, prompt 4个）

- [ ] **Step 3: 确认 index.ts 最终内容**

`packages/shared/src/index.ts` 应为：

```typescript
export * from './types.js'
export * from './errors.js'
export { Logger } from './logger.js'
export type { LoggerOptions } from './logger.js'
export { Spinner } from './spinner.js'
export { Prompt } from './prompt.js'
```

- [ ] **Step 4: Phase 1 完成**

此时 monorepo 基础结构和共享库已就绪，可以进入 Phase 2 构建 CLI 核心包。
