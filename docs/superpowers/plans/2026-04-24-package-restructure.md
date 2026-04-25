# 包结构重构 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 精简 monorepo 包结构：重命名 plugin-template → commands-template，删除 commands-core，重命名 commands-frontend → commands-cloudbuild（含命令前缀 fe: → cloudbuild:，删除 lint）。

**Architecture:** 纯文件系统重构。通过 git mv 重命名目录，手动更新所有引用。最后运行 pnpm install 重新生成锁文件。

**Tech Stack:** pnpm workspace monorepo, oclif CLI framework, git

---

## File Structure

| 操作 | 文件 | 职责 |
|------|------|------|
| 重命名 | `packages/plugin-template/` → `packages/commands-template/` | 脚手架模板 |
| 删除 | `packages/commands-core/` | 原 build/deploy/test 命令 |
| 重命名 | `packages/commands-frontend/` → `packages/commands-cloudbuild/` | cloudbuild 命令 |
| 修改 | `packages/cli/package.json` | 依赖和 oclif 配置 |
| 修改 | `packages/cli/src/commands/cli/plugins/create.ts` | 模板路径引用 |
| 修改 | `packages/commands-cloudbuild/package.json` | 包名 |
| 修改 | `packages/commands-cloudbuild/module.json` | 元数据 |
| 删除 | `packages/commands-cloudbuild/src/commands/fe/lint.ts` | lint 命令 |
| 重命名 | `packages/commands-cloudbuild/src/commands/fe/scaffold.ts` → `.../cloudbuild/scaffold.ts` | scaffold 命令 |
| 删除 | `packages/commands-cloudbuild/src/scripts/scaffold.sh` | 脚手架脚本 |
| 修改 | `README.md` | 用户文档 |
| 修改 | `docs/usage.md` | 使用手册 |
| 修改 | `CONTRIBUTING.md` | 开发指南 |

---

### Task 1: 重命名 plugin-template → commands-template

**Files:**
- Rename: `packages/plugin-template/` → `packages/commands-template/`
- Modify: `packages/cli/src/commands/cli/plugins/create.ts`

- [ ] **Step 1: git mv 重命名目录**

```bash
cd D:/codes/BuildMate/build-agent-cli
git mv packages/plugin-template packages/commands-template
```

- [ ] **Step 2: 更新 create.ts 中的模板路径**

将 `packages/cli/src/commands/cli/plugins/create.ts` 第 53 行和第 57 行中的 `'plugin-template'` 替换为 `'commands-template'`：

```typescript
// 第 53 行，改前：
const templateDir = join(packagesDir, 'plugin-template')
// 改后：
const templateDir = join(packagesDir, 'commands-template')
```

```typescript
// 第 57 行，改前：
this.error('Plugin template not found at packages/plugin-template/')
// 改后：
this.error('Template not found at packages/commands-template/')
```

- [ ] **Step 3: 验证构建**

Run: `cd D:/codes/BuildMate/build-agent-cli && pnpm build`
Expected: 所有包构建成功

- [ ] **Step 4: 提交**

```bash
git add packages/commands-template/ packages/cli/src/commands/cli/plugins/create.ts
git commit -m "refactor: rename plugin-template to commands-template"
```

---

### Task 2: 删除 commands-core 包

**Files:**
- Delete: `packages/commands-core/` (整个目录)
- Modify: `packages/cli/package.json`

- [ ] **Step 1: git rm 删除目录**

```bash
cd D:/codes/BuildMate/build-agent-cli
git rm -r packages/commands-core
```

- [ ] **Step 2: 更新 packages/cli/package.json**

从 `dependencies` 中删除：
```json
"@buildmate/commands-core": "workspace:*",
```

从 `oclif.plugins` 数组中删除：
```json
"@buildmate/commands-core",
```

从 `oclif.topics` 中删除这三个 topic：
```json
"build": {
  "description": "Build project artifacts"
},
"deploy": {
  "description": "Deploy project artifacts"
},
"test": {
  "description": "Run tests"
},
```

修改后的 `dependencies` 应为：
```json
"dependencies": {
  "@buildmate/commands-cloudbuild": "workspace:*",
  "@buildmate/shared": "workspace:*",
  ...
}
```

注意：此步骤中先将 `@buildmate/commands-frontend` 改为 `@buildmate/commands-cloudbuild`，与 Task 3 协同。如果分开提交，先保留 `@buildmate/commands-frontend`，Task 3 中再改。

**策略：Task 2 和 Task 3 在同一次 package.json 编辑中完成**，避免中间状态。具体做法：Task 2 只执行 `git rm -r packages/commands-core`，package.json 的修改推迟到 Task 3 一起做。

- [ ] **Step 3: 提交**

```bash
git add packages/commands-core/
git commit -m "refactor: remove commands-core package"
```

---

### Task 3: 重命名 commands-frontend → commands-cloudbuild

**Files:**
- Rename: `packages/commands-frontend/` → `packages/commands-cloudbuild/`
- Modify: `packages/commands-cloudbuild/package.json`
- Modify: `packages/commands-cloudbuild/module.json`
- Delete: `packages/commands-cloudbuild/src/commands/fe/lint.ts`
- Rename: `packages/commands-cloudbuild/src/commands/fe/scaffold.ts` → `.../cloudbuild/scaffold.ts`
- Delete: `packages/commands-cloudbuild/src/scripts/scaffold.sh`
- Modify: `packages/cli/package.json`

- [ ] **Step 1: git mv 重命名目录**

```bash
cd D:/codes/BuildMate/build-agent-cli
git mv packages/commands-frontend packages/commands-cloudbuild
```

- [ ] **Step 2: 删除 lint 命令和 scaffold.sh 脚本**

```bash
git rm packages/commands-cloudbuild/src/commands/fe/lint.ts
git rm packages/commands-cloudbuild/src/scripts/scaffold.sh
```

同时移除空的 scripts 目录：
```bash
rmdir packages/commands-cloudbuild/src/scripts
```

- [ ] **Step 3: 移动 scaffold.ts 到 cloudbuild/ 目录**

```bash
mkdir -p packages/commands-cloudbuild/src/commands/cloudbuild
git mv packages/commands-cloudbuild/src/commands/fe/scaffold.ts packages/commands-cloudbuild/src/commands/cloudbuild/scaffold.ts
```

移除空的 fe 目录：
```bash
rmdir packages/commands-cloudbuild/src/commands/fe
```

- [ ] **Step 4: 更新 scaffold.ts 中的类名和示例**

`packages/commands-cloudbuild/src/commands/cloudbuild/scaffold.ts`：

```typescript
// 改前：
export default class FeScaffold extends Command {
  static description = 'Create a new frontend project scaffold'
  static examples = ['<%= config.bin %> fe:scaffold my-app', '<%= config.bin %> fe:scaffold my-app --template react']
// ...
  const spinner = new Spinner(`Creating ${flags.template} project '${args.name}'...`)
// ...
  spinner.succeed(`Project '${args.name}' created with ${flags.template} template.`)
  // ...
  const scriptPath = this.getScriptPath('scaffold.sh')

  if (!existsSync(scriptPath)) {
    spinner.warn(`Script not found at ${scriptPath}, creating project directly.`)
    const { mkdirSync, writeFileSync } = await import('node:fs')
    mkdirSync(args.name, { recursive: true })
    writeFileSync(`${args.name}/package.json`, JSON.stringify({ name: args.name, scripts: {} }, null, 2))
    writeFileSync(`${args.name}/README.md`, `# ${args.name} (${flags.template})\n`)
    spinner.succeed(`Project '${args.name}' created with ${flags.template} template.`)
    return
  }

  await runner.run({
    type: 'shell',
    path: scriptPath,
    args: [args.name, flags.template],
    cwd: process.cwd(),
  })
```

改为：
```typescript
import { Command, Args, Flags } from '@oclif/core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { Spinner } from '@buildmate/shared'

export default class CloudbuildScaffold extends Command {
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

移除了对 `scaffold.sh` 脚本和 `ScriptRunner` 的依赖，直接内联创建项目。

- [ ] **Step 5: 更新 commands-cloudbuild/package.json**

```json
{
  "name": "@buildmate/commands-cloudbuild",
  "version": "0.1.0",
  "description": "CloudBuild commands for BuildAgent CLI",
  "type": "module",
  "main": "./dist/index.js",
  "files": ["/dist", "/oclif.manifest.json"],
  "scripts": {
    "build": "tsup",
    "test": "vitest run --passWithNoTests",
    "clean": "rimraf dist oclif.manifest.json"
  },
  "dependencies": {
    "@oclif/core": "^4",
    "@buildmate/shared": "workspace:*"
  },
  "devDependencies": {
    "rimraf": "^6.0.0",
    "tsup": "^8.0.0",
    "typescript": "^5.7.0"
  },
  "oclif": {
    "commands": "./dist/commands",
    "topics": {
      "cloudbuild": { "description": "CloudBuild commands" }
    }
  }
}
```

- [ ] **Step 6: 更新 commands-cloudbuild/module.json**

```json
{
  "id": "@buildmate/commands-cloudbuild",
  "name": "CloudBuild Commands",
  "department": "cloudbuild",
  "version": "0.1.0",
  "description": "Cloud build tooling commands",
  "topics": ["cloudbuild"],
  "scripts": {},
  "dependencies": {}
}
```

- [ ] **Step 7: 更新 packages/cli/package.json（合并 Task 2 的清理）**

完整的更新后 `dependencies`：
```json
"dependencies": {
  "@buildmate/commands-cloudbuild": "workspace:*",
  "@buildmate/shared": "workspace:*",
  "@oclif/core": "^4",
  "@oclif/plugin-autocomplete": "^3.2.45",
  "@oclif/plugin-commands": "^4.1.47",
  "@oclif/plugin-help": "^6",
  "@oclif/plugin-not-found": "^3.2.80",
  "@oclif/plugin-plugins": "^5",
  "@oclif/plugin-search": "^1.2.44",
  "@oclif/plugin-version": "^2.2.42",
  "@oclif/plugin-which": "^3.2.49",
  "@oclif/plugin-update": "^4",
  "picocolors": "^1.1.1"
}
```

完整的更新后 `oclif.plugins`：
```json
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
  "@buildmate/commands-cloudbuild"
]
```

完整的更新后 `oclif.topics`（删除 build、deploy、test、fe、fe:lib，添加 cloudbuild）：
```json
"topics": {
  "cli": {
    "description": "CLI management commands"
  },
  "cli:auth": {
    "description": "Authentication and token management"
  },
  "cli:auth:token": {
    "description": "Manage named API tokens"
  },
  "cli:config": {
    "description": "Configuration management"
  },
  "cli:plugins": {
    "description": "Manage CLI plugins"
  },
  "cloudbuild": {
    "description": "CloudBuild commands"
  }
}
```

- [ ] **Step 8: 重新安装依赖，重新生成锁文件**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm install
```

Expected: 无错误，`pnpm-lock.yaml` 自动更新

- [ ] **Step 9: 构建并运行测试**

```bash
pnpm build
pnpm test
```

Expected: 所有包构建成功，39 个测试通过（shared 29 + cli 10）

- [ ] **Step 10: 验证 CLI 命令**

```bash
node packages/cli/bin/run.js cloudbuild:scaffold --help
```

Expected: 显示 cloudbuild:scaffold 的帮助信息

验证已删除命令不存在：
```bash
node packages/cli/bin/run.js build 2>&1
```
Expected: 显示 "command not found" 错误

- [ ] **Step 11: 提交**

```bash
git add packages/commands-cloudbuild/ packages/cli/package.json pnpm-lock.yaml
git commit -m "refactor: rename commands-frontend to commands-cloudbuild, remove commands-core deps"
```

---

### Task 4: 更新文档

**Files:**
- Modify: `README.md`
- Modify: `docs/usage.md`
- Modify: `CONTRIBUTING.md`

- [ ] **Step 1: 更新 README.md**

**项目描述**（第 3 行）：
```markdown
企业内部工具链平台 — 统一管理 CloudBuild 等工具命令。
```

**快速上手**（第 40-57 行），删除 build/deploy 示例，更新 fe:scaffold：
```markdown
## 快速上手

```bash
# 设置 Token（加密存储到 ~/.buildagentcli/config.json）
bac cli:auth:token:set gitlab glpat-xxxxxxxxxx -d "GitLab Token"

# 设置配置
bac cli:config:set registry https://npm.example.com

# 创建 CloudBuild 项目脚手架
bac cloudbuild:scaffold my-app --template vue
```
```

**命令概览表**（第 59-88 行），删除 "核心" 和 "前端" 行，添加 "CloudBuild"：
```markdown
| 分组 | 命令 | 说明 |
|------|------|------|
| 认证 | `cli:auth:login` | 交互式登录 |
| | `cli:auth:logout` | 清除所有 Token |
| | `cli:auth:status` | 查看认证状态 |
| | `cli:auth:token:set` | 设置命名 Token |
| | `cli:auth:token:list` | 列出 Token 名称 |
| | `cli:auth:token:remove` | 删除指定 Token |
| 配置 | `cli:config:get` | 获取配置值 |
| | `cli:config:set` | 设置配置值 |
| CLI | `cli:plugins:install` | 安装插件 |
| | `cli:plugins:uninstall` | 卸载插件 |
| | `cli:plugins:list` | 列出已安装插件 |
| | `cli:plugins:link` | 链接本地插件 |
| | `cli:plugins:update` | 更新所有插件 |
| | `cli:plugins:create` | 创建新命令模块 |
| CloudBuild | `cloudbuild:scaffold` | 创建项目脚手架 |
| 其他 | `update` | 更新 CLI 版本 |
| | `help` | 查看帮助 |
| | `autocomplete` | Shell 自动补全 |
| | `commands` | 列出所有命令 |
| | `search` | 搜索命令 |
| | `version` | 查看版本 |
| | `which` | 显示命令来源 |
```

**项目结构**（第 92-102 行）：
```markdown
## 项目结构

```
build-agent-cli/
├── packages/
│   ├── shared/                  # 共享库（Logger、Spinner、ScriptRunner 等）
│   ├── cli/                     # CLI 入口（cli:auth、cli:config、cli:plugins 命令）
│   ├── commands-cloudbuild/     # CloudBuild 命令（cloudbuild:*）
│   └── commands-template/       # 新模块脚手架模板
├── .github/workflows/           # CI/CD
└── pnpm-workspace.yaml          # Monorepo 配置
```
```

- [ ] **Step 2: 更新 docs/usage.md**

**内置插件表**（第 174-177 行），替换为：
```markdown
| 插件 | 命令前缀 | 说明 |
|------|----------|------|
| `@buildmate/commands-cloudbuild` | `cloudbuild` | CloudBuild 命令 |
```

**删除"核心命令"整个章节**（第 254-330 行，从 `## 核心命令` 到 `---`）。

**删除"前端命令"整个章节**（第 333-378 行，从 `## 前端命令` 到 `---`）。

**在"插件管理"章节之后添加 CloudBuild 章节**（原"核心命令"位置）：
```markdown
---

## CloudBuild 命令

### cloudbuild:scaffold — 创建项目脚手架

使用预置模板创建项目。

```bash
# 创建 React 项目（默认模板）
bac cloudbuild:scaffold my-app

# 创建 Vue 项目
bac cloudbuild:scaffold my-app --template vue

# 创建原生项目
bac cloudbuild:scaffold my-app --template vanilla
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | 项目名称 |

**选项：**

| 选项 | 说明 |
|------|------|
| `-t, --template` | 项目模板（`react` / `vue` / `vanilla`，默认 `react`） |

---
```

**更新"常见场景"** — 删除"部署项目到生产环境"和"创建前端项目"，将"创建前端项目"改为：
```markdown
### 创建 CloudBuild 项目

```bash
bac cloudbuild:scaffold my-app --template vue
cd my-app
```
```

更新"新人入职"中删除 build/deploy 示例：
```markdown
### 新人入职

```bash
# 1. 克隆并安装
git clone <repo-url> && cd build-agent-cli
pnpm install && pnpm build

# 2. 设置认证
bac cli:auth:token:set gitlab <your-token> -d "GitLab Token"

# 3. 配置 Registry（如果使用私有 Registry）
bac cli:config:set registry https://npm.example.com

# 4. 开始使用
bac cloudbuild:scaffold my-app
```
```

- [ ] **Step 3: 更新 CONTRIBUTING.md**

**项目结构树**（第 37-87 行），将 `commands-core`、`commands-frontend`、`plugin-template` 相关行替换为：
```
│   ├── commands-cloudbuild/     # @buildmate/commands-cloudbuild
│   │   └── src/commands/
│   │       └── cloudbuild/
│   │           └── scaffold.ts  # cloudbuild:scaffold 命令
│   │
│   └── commands-template/       # 脚手架模板
│       └── src/commands/
│           └── hello.ts         # 示例命令
```

**依赖关系图**（第 89-98 行）：
```
@buildmate/cli
  ├── @buildmate/shared
  └── @buildmate/commands-cloudbuild ──→ @buildmate/shared
```

**各包职责表**（第 100-108 行）：
```markdown
| 包 | 职责 |
|----|------|
| `shared` | 公共类型、工具类（Logger、Spinner、Prompt、ScriptRunner） |
| `cli` | CLI 入口，内置认证、配置、插件管理命令 |
| `commands-cloudbuild` | CloudBuild 命令（cloudbuild:scaffold） |
| `commands-template` | 新模块的脚手架模板 |
```

**构建示例**（第 362-368 行），删除 commands-core 构建：
```markdown
```bash
# 全量构建（推荐，自动按依赖顺序）
pnpm build

# 单包构建
pnpm --filter @buildmate/shared build

# 清理构建产物
pnpm clean
```
```

**命名规范**（第 239-250 行），更新示例表：
```markdown
| 文件路径 | 命令 |
|----------|------|
| `src/commands/cloudbuild/scaffold.ts` | `cloudbuild:scaffold` |
| `src/commands/infra/deploy.ts` | `infra:deploy` |
| `src/commands/infra/db/migrate.ts` | `infra:db:migrate` |
```

**commit scope 表**（第 446-453 行）：
```markdown
| 范围 | 包 |
|------|------|
| `shared` | `@buildmate/shared` |
| `cli` | `@buildmate/cli` |
| `commands-cloudbuild` | `@buildmate/commands-cloudbuild` |
```

- [ ] **Step 4: 提交**

```bash
git add README.md docs/usage.md CONTRIBUTING.md
git commit -m "docs: update documentation for package restructure"
```

---

### Task 5: 最终验证

- [ ] **Step 1: 全量构建和测试**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm build
pnpm test
```

Expected: 构建成功，39 个测试通过（shared 29 + cli 10）

- [ ] **Step 2: 验证 CLI 命令可用**

```bash
node packages/cli/bin/run.js cloudbuild:scaffold --help
node packages/cli/bin/run.js cli:plugins:create --help
```

Expected: 两个命令都显示帮助信息

- [ ] **Step 3: 验证已删除命令不存在**

```bash
node packages/cli/bin/run.js build 2>&1
node packages/cli/bin/run.js deploy 2>&1
node packages/cli/bin/run.js fe:scaffold 2>&1
node packages/cli/bin/run.js fe:lint 2>&1
```

Expected: 全部显示 "command not found" 或类似错误

- [ ] **Step 4: 验证目录结构**

```bash
ls D:/codes/BuildMate/build-agent-cli/packages/
```

Expected: 输出只包含 `cli  commands-cloudbuild  commands-template  shared`
