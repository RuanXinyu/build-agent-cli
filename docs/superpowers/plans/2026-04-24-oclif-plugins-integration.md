# Oclif Plugins Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace custom module:* commands and update command with official oclif plugins, add cli:plugins:* command group, and add plugin-update for CLI self-update.

**Architecture:** Delete ModuleRegistry and module:* commands. Create new cli:plugins:* commands that wrap @oclif/plugin-plugins commands. Add @oclif/plugin-update for CLI self-update from S3. Update all documentation.

**Tech Stack:** @oclif/plugin-update, @oclif/plugin-plugins, oclif core

**Depends on:** Phase 1-5 complete, documentation written

---

## Task 1: Delete module:* commands, update command, and ModuleRegistry

**Files:**
- Delete: `packages/cli/src/commands/module/list.ts`
- Delete: `packages/cli/src/commands/module/install.ts`
- Delete: `packages/cli/src/commands/module/uninstall.ts`
- Delete: `packages/cli/src/commands/update.ts`
- Delete: `packages/shared/src/module-registry.ts`
- Delete: `packages/shared/src/__tests__/module-registry.test.ts`
- Modify: `packages/shared/src/types.ts` — remove ModuleSource, ModuleMeta, ModuleRegistryEntry, ModuleRegistry types
- Modify: `packages/shared/src/index.ts` — remove ModuleRegistry export

- [ ] **Step 1: Delete module command files and update command**

```bash
cd D:/codes/BuildMate/build-agent-cli
rm packages/cli/src/commands/module/list.ts
rm packages/cli/src/commands/module/install.ts
rm packages/cli/src/commands/module/uninstall.ts
rm packages/cli/src/commands/update.ts
```

Delete the module directory if empty:

```bash
rmdir packages/cli/src/commands/module 2>/dev/null || true
```

- [ ] **Step 2: Delete ModuleRegistry source and test**

```bash
cd D:/codes/BuildMate/build-agent-cli
rm packages/shared/src/module-registry.ts
rm packages/shared/src/__tests__/module-registry.test.ts
```

- [ ] **Step 3: Remove ModuleRegistry export from shared/index.ts**

Edit `packages/shared/src/index.ts` — remove the last line:

```
export { ModuleRegistry } from './module-registry.js'
```

The file should become:

```typescript
export * from './types.js'
export * from './errors.js'
export { Logger } from './logger.js'
export type { LoggerOptions } from './logger.js'
export { Spinner } from './spinner.js'
export { Prompt } from './prompt.js'
export { ScriptRunner } from './script-runner.js'
```

- [ ] **Step 4: Remove module-related types from shared/types.ts**

Edit `packages/shared/src/types.ts` — remove the entire "模块管理相关类型" section (ModuleSource, ModuleMeta, ModuleRegistryEntry, ModuleRegistry types).

The file should become:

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

- [ ] **Step 5: Update cli package.json — remove module topic, add cli topics, add plugin-update**

Edit `packages/cli/package.json`:

1. Add to `dependencies`:
```json
"@oclif/plugin-update": "^4",
```

2. Add to `oclif.plugins` array (after `@oclif/plugin-which`):
```json
"@oclif/plugin-update",
```

3. Remove from `oclif.topics`:
```json
"module": { "description": "Install and manage command modules" },
```

4. Add to `oclif.topics`:
```json
"cli": { "description": "CLI management commands" },
"cli:plugins": { "description": "Manage CLI plugins" },
```

5. Add `update` config inside the `oclif` block (after `pluginPrefix`):
```json
"update": {
  "s3": {
    "bucket": "buildagentcli-updates"
  },
  "autoupdate": {
    "debounce": 7
  }
}
```

The complete updated `package.json` should be:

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
    "@buildmate/commands-core": "workspace:*",
    "@buildmate/commands-frontend": "workspace:*",
    "@buildmate/shared": "workspace:*",
    "@oclif/core": "^4",
    "@oclif/plugin-autocomplete": "^3.2.45",
    "@oclif/plugin-commands": "^4.1.47",
    "@oclif/plugin-help": "^6",
    "@oclif/plugin-not-found": "^3.2.80",
    "@oclif/plugin-plugins": "^5",
    "@oclif/plugin-search": "^1.2.44",
    "@oclif/plugin-update": "^4",
    "@oclif/plugin-version": "^2.2.42",
    "@oclif/plugin-which": "^3.2.49",
    "picocolors": "^1.1.1"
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
      "@oclif/plugin-plugins",
      "@oclif/plugin-not-found",
      "@oclif/plugin-autocomplete",
      "@oclif/plugin-commands",
      "@oclif/plugin-help",
      "@oclif/plugin-search",
      "@oclif/plugin-version",
      "@oclif/plugin-which",
      "@oclif/plugin-update",
      "@buildmate/commands-core",
      "@buildmate/commands-frontend"
    ],
    "topics": {
      "auth": { "description": "Authentication and token management" },
      "auth:token": { "description": "Manage named API tokens" },
      "config": { "description": "Configuration management" },
      "cli": { "description": "CLI management commands" },
      "cli:plugins": { "description": "Manage CLI plugins" },
      "build": { "description": "Build project artifacts" },
      "deploy": { "description": "Deploy project artifacts" },
      "test": { "description": "Run tests" },
      "fe": { "description": "Frontend department commands" },
      "fe:lib": { "description": "Frontend component library commands" },
      "dev": { "description": "Development tools" }
    },
    "hooks": {},
    "scope": "buildmate",
    "pluginPrefix": "commands",
    "update": {
      "s3": {
        "bucket": "buildagentcli-updates"
      },
      "autoupdate": {
        "debounce": 7
      }
    }
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
```

- [ ] **Step 6: Install dependencies and build**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm install
pnpm build
```

Expected: All packages build successfully.

- [ ] **Step 7: Run tests**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm test
```

Expected: 39 tests pass (36 shared - 7 module-registry + 10 cli). The 3 packages without tests still pass with --passWithNoTests.

- [ ] **Step 8: Verify help output**

```bash
cd D:/codes/BuildMate/build-agent-cli
node packages/cli/bin/run.js help
```

Expected: `cli` topic visible, `module` topic gone, `update` command from plugin-update visible.

- [ ] **Step 9: Commit**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add -A
git commit -m "refactor: remove module:* commands, update command, and ModuleRegistry

Replace with cli:plugins:* commands and @oclif/plugin-update.
ModuleRegistry removed as plugins:* provides equivalent functionality."
```

---

## Task 2: Create cli:plugins:* command group

**Files:**
- Create: `packages/cli/src/commands/cli/plugins/install.ts`
- Create: `packages/cli/src/commands/cli/plugins/uninstall.ts`
- Create: `packages/cli/src/commands/cli/plugins/list.ts`
- Create: `packages/cli/src/commands/cli/plugins/link.ts`
- Create: `packages/cli/src/commands/cli/plugins/update.ts`

- [ ] **Step 1: Create cli:plugins:install**

Create `packages/cli/src/commands/cli/plugins/install.ts`:

```typescript
import { Command, Args, Flags } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class CliPluginsInstall extends Command {
  static description = 'Install a CLI plugin'
  static examples = [
    '<%= config.bin %> cli:plugins:install @buildmate/commands-infra',
    '<%= config.bin %> cli:plugins:install ./packages/commands-infra',
  ]

  static args = {
    name: Args.string({
      description: 'Plugin name (npm package), local path, or git URL',
      required: true,
    }),
  }

  static flags = {
    dev: Flags.boolean({
      description: 'Link local plugin for development (auto-detected for local paths)',
      default: false,
      char: 'd',
    }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(CliPluginsInstall)
    const isLocal = args.name.startsWith('./') || args.name.startsWith('../') || args.name.startsWith('/')
    const spinner = new Spinner(`Installing ${args.name}...`)
    spinner.start()

    try {
      if (isLocal || flags.dev) {
        await this.config.runCommand('plugins:link', [args.name])
      } else {
        await this.config.runCommand('plugins:install', [args.name])
      }
      spinner.succeed(`Plugin '${args.name}' installed.`)
    } catch (err: any) {
      spinner.fail(`Failed to install '${args.name}'`)
      this.error(err.message)
    }
  }
}
```

- [ ] **Step 2: Create cli:plugins:uninstall**

Create `packages/cli/src/commands/cli/plugins/uninstall.ts`:

```typescript
import { Command, Args } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class CliPluginsUninstall extends Command {
  static description = 'Uninstall a CLI plugin'
  static examples = [
    '<%= config.bin %> cli:plugins:uninstall @buildmate/commands-infra',
  ]

  static args = {
    name: Args.string({
      description: 'Plugin name to uninstall',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(CliPluginsUninstall)
    const spinner = new Spinner(`Uninstalling ${args.name}...`)
    spinner.start()

    try {
      await this.config.runCommand('plugins:uninstall', [args.name])
      spinner.succeed(`Plugin '${args.name}' uninstalled.`)
    } catch (err: any) {
      spinner.fail(`Failed to uninstall '${args.name}'`)
      this.error(err.message)
    }
  }
}
```

- [ ] **Step 3: Create cli:plugins:list**

Create `packages/cli/src/commands/cli/plugins/list.ts`:

```typescript
import { Command } from '@oclif/core'

export default class CliPluginsList extends Command {
  static description = 'List installed CLI plugins'
  static examples = ['<%= config.bin %> cli:plugins:list']

  public async run(): Promise<void> {
    await this.config.runCommand('plugins', [])
  }
}
```

- [ ] **Step 4: Create cli:plugins:link**

Create `packages/cli/src/commands/cli/plugins/link.ts`:

```typescript
import { Command, Args } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class CliPluginsLink extends Command {
  static description = 'Link a local plugin for development'
  static examples = [
    '<%= config.bin %> cli:plugins:link ./packages/commands-infra',
  ]

  static args = {
    path: Args.string({
      description: 'Local path to the plugin',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(CliPluginsLink)
    const spinner = new Spinner(`Linking ${args.path}...`)
    spinner.start()

    try {
      await this.config.runCommand('plugins:link', [args.path])
      spinner.succeed(`Plugin linked from ${args.path}.`)
    } catch (err: any) {
      spinner.fail(`Failed to link '${args.path}'`)
      this.error(err.message)
    }
  }
}
```

- [ ] **Step 5: Create cli:plugins:update**

Create `packages/cli/src/commands/cli/plugins/update.ts`:

```typescript
import { Command } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class CliPluginsUpdate extends Command {
  static description = 'Update all installed CLI plugins'
  static examples = ['<%= config.bin %> cli:plugins:update']

  public async run(): Promise<void> {
    const spinner = new Spinner('Updating plugins...')
    spinner.start()

    try {
      await this.config.runCommand('plugins:update', [])
      spinner.succeed('All plugins are up to date.')
    } catch (err: any) {
      spinner.fail('Plugin update failed')
      this.error(err.message)
    }
  }
}
```

- [ ] **Step 6: Build and verify**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli build
node packages/cli/bin/run.js cli:plugins:list
```

Expected: Lists installed plugins.

- [ ] **Step 7: Commit**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/commands/cli/
git commit -m "feat(cli): add cli:plugins:* command group wrapping plugin-plugins"
```

---

## Task 3: Update documentation

**Files:**
- Modify: `README.md`
- Modify: `docs/usage.md`
- Modify: `CONTRIBUTING.md`

- [ ] **Step 1: Update README.md command overview table**

In `README.md`, replace the entire "命令概览" table (the section from `## 命令概览` to just before `## 项目结构`) with:

```markdown
## 命令概览

| 分组 | 命令 | 说明 |
|------|------|------|
| 认证 | `auth:login` | 交互式登录 |
| | `auth:logout` | 清除所有 Token |
| | `auth:status` | 查看认证状态 |
| | `auth:token:set` | 设置命名 Token |
| | `auth:token:list` | 列出 Token 名称 |
| | `auth:token:remove` | 删除指定 Token |
| 配置 | `config:get` | 获取配置值 |
| | `config:set` | 设置配置值 |
| CLI | `cli:plugins:install` | 安装插件 |
| | `cli:plugins:uninstall` | 卸载插件 |
| | `cli:plugins:list` | 列出已安装插件 |
| | `cli:plugins:link` | 链接本地插件 |
| | `cli:plugins:update` | 更新所有插件 |
| 核心 | `build` | 构建项目 |
| | `deploy` | 部署项目 |
| | `test` | 运行测试 |
| 前端 | `fe:scaffold` | 创建前端脚手架 |
| | `fe:lint` | 前端代码检查 |
| 开发 | `dev:create-module` | 创建新命令模块 |
| 其他 | `update` | 更新 CLI 版本 |
| | `help` | 查看帮助 |
| | `autocomplete` | Shell 自动补全 |
| | `commands` | 列出所有命令 |
| | `search` | 搜索命令 |
| | `version` | 查看版本 |
| | `which` | 显示命令来源 |
```

Also update the project structure line:
```
│   ├── cli/                 # CLI 入口（auth、config、cli:plugins 命令）
```

- [ ] **Step 2: Update docs/usage.md — replace "模块管理" section**

In `docs/usage.md`, replace the entire `## 模块管理` section with:

```markdown
## 插件管理

插件是按部门或功能划分的命令包。通过 cli:plugins:* 命令管理。

### 内置插件

以下插件随 CLI 一起安装，无需手动安装：

| 插件 | 命令前缀 | 说明 |
|------|----------|------|
| `@buildmate/commands-core` | `build`, `deploy`, `test` | 核心构建/部署/测试命令 |
| `@buildmate/commands-frontend` | `fe` | 前端部门命令 |

### cli:plugins:install — 安装插件

```bash
# 从 npm 安装
bac cli:plugins:install @buildmate/commands-infra

# 从本地路径安装（自动使用 link 模式）
bac cli:plugins:install ./packages/commands-infra

# 开发模式（链接本地源码，修改即时生效）
bac cli:plugins:install ./packages/commands-infra --dev
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | npm 包名、本地路径或 Git URL |

**选项：**

| 选项 | 说明 |
|------|------|
| `-d, --dev` | 开发模式，链接本地源码 |

### cli:plugins:uninstall — 卸载插件

```bash
bac cli:plugins:uninstall @buildmate/commands-infra
```

### cli:plugins:list — 列出已安装插件

```bash
bac cli:plugins:list
```

### cli:plugins:link — 链接本地插件

```bash
bac cli:plugins:link ./packages/commands-infra
```

用于开发时链接本地插件目录，修改代码后无需重新安装。

### cli:plugins:update — 更新所有插件

```bash
bac cli:plugins:update
```

### update — 更新 CLI 版本

```bash
# 更新到最新稳定版
bac update

# 查看可用版本
bac update --available

# 更新到指定版本
bac update --version 1.0.0
```

**选项：**

| 选项 | 说明 |
|------|------|
| `--available` | 查看可用版本 |
| `--version <version>` | 安装指定版本 |
| `--force` | 强制重新下载 |
| `-a, --interactive` | 交互选择版本 |
```

Also update the "常见场景 > 安装部门模块" section to use `cli:plugins:install` instead of `module:install`:

```markdown
### 安装部门插件

```bash
# 从 npm 安装
bac cli:plugins:install @buildmate/commands-infra

# 验证安装
bac cli:plugins:list

# 使用新命令
bac infra:hello
```
```

- [ ] **Step 3: Update CONTRIBUTING.md**

In `CONTRIBUTING.md`, make these changes:

1. In the project structure tree, remove `module-registry.ts` line and update comment:

```
│   │       ├── script-runner.ts # ScriptRunner 脚本执行
│   │       ├── module-registry.ts # ModuleRegistry 模块注册    ← 删除这行
```

2. In the "各包职责" table, update `shared` row:
```
| `shared` | 公共类型、工具类（Logger、Spinner、Prompt、ScriptRunner） |
```
(remove ModuleRegistry)

3. In the "生成后的下一步操作" section of "创建新模块", replace the module:install reference. The `dev:create-module` command already auto-registers in CLI's package.json, so just update the test line. No change needed since dev:create-module output already shows `node packages/cli/bin/run.js`.

4. In the "本地调试" section, add cli:plugins:link example:

After the existing examples, add:
```bash
# 链接新开发的模块（开发模式）
bac cli:plugins:link ./packages/commands-infra
```

- [ ] **Step 4: Commit**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add README.md docs/usage.md CONTRIBUTING.md
git commit -m "docs: update docs for cli:plugins:* and plugin-update"
```

---

## Task 4: Final verification

- [ ] **Step 1: Full build**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm build
```

Expected: All packages build successfully.

- [ ] **Step 2: Full test**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm test
```

Expected: 39 tests pass (29 shared + 10 cli).

- [ ] **Step 3: Verify CLI help**

```bash
cd D:/codes/BuildMate/build-agent-cli
node packages/cli/bin/run.js help
```

Expected:
- `cli` topic visible in TOPICS
- `module` topic NOT visible
- `update` command visible (from plugin-update)

- [ ] **Step 4: Verify cli:plugins commands**

```bash
cd D:/codes/BuildMate/build-agent-cli
node packages/cli/bin/run.js cli:plugins:install --help
node packages/cli/bin/run.js cli:plugins:list
```

Expected: Commands respond with help text and plugin list.

- [ ] **Step 5: Verify update command from plugin-update**

```bash
cd D:/codes/BuildMate/build-agent-cli
node packages/cli/bin/run.js update --help
```

Expected: Shows plugin-update's update command help with --available, --version, --force flags.

- [ ] **Step 6: Final commit if any changes remain**

```bash
cd D:/codes/BuildMate/build-agent-cli
git status
# If clean, no commit needed
# If changes, commit them
git add -A
git commit -m "chore: finalize oclif plugins integration"
```
