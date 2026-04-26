# BaseCommand 重构设计

**Goal:** 删除无用的 Logger 封装，创建 BaseCommand 基类统一命令开发模式，将 ConfigManager 和 AuthManager 集成到 BaseCommand 中，所有命令和插件共享。

**Scope:** 删除 Logger、移动 ConfigManager/AuthManager 到 shared、创建 BaseCommand、改造全部 10 个命令、更新文档。

---

## 1. 删除 Logger

Logger（`packages/shared/src/logger.ts`）在所有命令中均未使用，命令全部使用 oclif 的 `this.log()`。

**删除：**
- `packages/shared/src/logger.ts`
- `packages/shared/src/__tests__/logger.test.ts`
- `packages/shared/src/index.ts` 中的 Logger 导出

---

## 2. 移动 ConfigManager 和 AuthManager 到 shared

### ConfigManager: `cli/src/lib/config.ts` → `shared/src/config.ts`

当前 ConfigManager 硬编码 `homedir()/.buildagentcli/` 作为配置目录。改为接受 `configDir` 参数，由 BaseCommand 传入 `this.config.configDir`（oclif 平台原生目录）。

```typescript
// shared/src/config.ts
export class ConfigManager {
  private configDir: string

  constructor(configDir: string) {
    this.configDir = configDir
    mkdirSync(this.configDir, { recursive: true })
  }

  getConfigDir(): string
  readGlobalConfig(): Promise<GlobalConfig>
  writeGlobalConfig(config: GlobalConfig): Promise<void>
  readProjectConfig(projectDir: string): Promise<ProjectConfig>
  writeProjectConfig(projectDir: string, config: ProjectConfig): Promise<void>
  mergeConfig(projectDir?: string): Promise<GlobalConfig & ProjectConfig>
}
```

**破坏性变更：** 配置目录从 `~/.buildagentcli/` 变为 oclif 的 `configDir`（Windows: `%LOCALAPPDATA%/buildagentcli`，macOS: `~/Library/Caches/buildagentcli`，Linux: `~/.cache/buildagentcli`）。现有用户需要手动迁移配置。

### AuthManager: `cli/src/lib/auth.ts` → `shared/src/auth.ts`

直接搬移，无需改动逻辑。AuthManager 通过构造函数接收 ConfigManager，由 BaseCommand 创建并传入。

```typescript
// shared/src/auth.ts
export class AuthManager {
  constructor(private configManager: ConfigManager) {}
  setToken(name: string, value: string, description?: string): Promise<void>
  getToken(name: string): Promise<string>
  getTokenEntry(name: string): Promise<TokenEntry>
  listTokenNames(): Promise<string[]>
  removeToken(name: string): Promise<void>
}
```

**删除：**
- `packages/cli/src/lib/config.ts`
- `packages/cli/src/lib/auth.ts`
- 如果 `packages/cli/src/lib/` 目录清空，删除该目录

---

## 3. BaseCommand（`shared/src/base-command.ts`）

参考 oclif 官方 Base Class 模式，提供：

- 共享 flags（`--verbose`）
- 类型安全的 `this.flags` 和 `this.args`
- `this.configManager` — ConfigManager 实例
- `this.authManager` — AuthManager 实例
- `this.userConfig` — 异步方法 `getUserConfig()` 返回合并配置

```typescript
// shared/src/base-command.ts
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

**shared/src/index.ts 更新后的导出：**

```typescript
export * from './types.js'
export * from './errors.js'
export { BaseCommand } from './base-command.js'
export type { Flags, Args } from './base-command.js'
export { ConfigManager } from './config.js'
export { AuthManager } from './auth.js'
export { Spinner } from './spinner.js'
export { Prompt } from './prompt.js'
export { ScriptRunner } from './script-runner.js'
```

---

## 4. 改造所有命令

### cli 命令（auth + config，8 个）

所有命令从 `extends Command` 改为 `extends BaseCommand<typeof XxxCommand>`，删除手动的 `new ConfigManager()` 和 `new AuthManager()` 样板代码。

**改造前：**
```typescript
import { Command } from '@oclif/core'
import { ConfigManager } from '../../lib/config.js'
import { AuthManager } from '../../lib/auth.js'

export default class AuthLogin extends Command {
  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)
    // ...
  }
}
```

**改造后：**
```typescript
import { BaseCommand } from '@buildmate/shared'

export default class AuthLogin extends BaseCommand<typeof AuthLogin> {
  public async run(): Promise<void> {
    const { authManager } = this
    // ...
  }
}
```

### plugin-cloudbuild（1 个）

```typescript
// 改造前
import { Command, Args, Flags } from '@oclif/core'

// 改造后
import { BaseCommand, Args, Flags } from '@buildmate/shared'
// 注意：Args 和 Flags 仍从 @oclif/core 导入（它们不是从 shared 重导出的）
```

实际上 `Args` 和 `Flags` 仍从 `@oclif/core` 导入，因为它们是 oclif 核心 API。BaseCommand 只替代 `Command`。

### plugin-tools（1 个）

同上，`extends BaseCommand<typeof Hello>`。

---

## 5. 测试更新

### 删除
- `packages/shared/src/__tests__/logger.test.ts`

### 移动并更新
- `packages/cli/src/__tests__/lib/config.test.ts` → `packages/shared/src/__tests__/config.test.ts`
- `packages/cli/src/__tests__/lib/auth.test.ts` → `packages/shared/src/__tests__/auth.test.ts`

测试中 ConfigManager 构造函数从 `new ConfigManager(baseDir)` 改为 `new ConfigManager(configDir)`（参数含义不变，只是不再内部拼接 `homedir`）。

### 新增
- `packages/shared/src/__tests__/base-command.test.ts` — 验证 BaseCommand 的 init()、configManager/authManager 懒加载、flags 解析

---

## 6. 文档更新

- `docs/usage.md` — 删除 Logger 相关说明，更新 BaseCommand 使用示例
- `CONTRIBUTING.md` — 更新项目结构（删除 cli/src/lib/，shared 新增文件），更新"编写第一个命令"示例使用 BaseCommand，更新共享库说明
- `README.md` — 如有 Logger 相关特性描述则移除

---

## 7. 文件变动清单

| 操作 | 文件 |
|------|------|
| 删除 | `shared/src/logger.ts` |
| 删除 | `shared/src/__tests__/logger.test.ts` |
| 删除 | `cli/src/lib/config.ts` |
| 删除 | `cli/src/lib/auth.ts` |
| 新增 | `shared/src/base-command.ts` |
| 移动 | `cli/src/lib/config.ts` → `shared/src/config.ts`（改造构造函数） |
| 移动 | `cli/src/lib/auth.ts` → `shared/src/auth.ts` |
| 移动 | `cli/src/__tests__/lib/config.test.ts` → `shared/src/__tests__/config.test.ts` |
| 移动 | `cli/src/__tests__/lib/auth.test.ts` → `shared/src/__tests__/auth.test.ts` |
| 新增 | `shared/src/__tests__/base-command.test.ts` |
| 修改 | `shared/src/index.ts`（更新导出） |
| 修改 | 全部 10 个命令文件 |
| 修改 | `docs/usage.md`, `CONTRIBUTING.md`, `README.md` |
