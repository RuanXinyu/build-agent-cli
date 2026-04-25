# Documentation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create 3 Chinese-language documentation files: README.md (project overview + quick start), docs/usage.md (full command reference), and CONTRIBUTING.md (development guide for module authors).

**Architecture:** Three standalone Markdown files, each targeting a distinct audience. README.md for first-time visitors, docs/usage.md for CLI users, CONTRIBUTING.md for module developers. No code changes required.

**Tech Stack:** Markdown only

**Depends on:** Phase 1-5 complete (all code and commands exist)

---

## Task 1: README.md

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README.md**

```markdown
# BuildAgentCLI

企业内部工具链平台 — 统一管理构建、部署、测试等工具命令。

## 特性

- **多部门插件架构** — 按部门/团队划分命令模块，内置与 npm 插件并存
- **Token 加密存储** — AES-256-GCM 加密，支持管理多个命名 Token
- **Shell / Python 脚本集成** — 命令可直接调用 Shell 或 Python 脚本
- **交互式脚手架** — 一条命令创建新的命令模块
- **分层配置** — 全局配置 + 项目级配置，支持点号路径

## 前置要求

- Node.js >= 18
- pnpm >= 10
- Git

## 安装

```bash
git clone <repo-url> && cd build-agent-cli
pnpm install
pnpm build
```

验证安装：

```bash
node packages/cli/bin/run.js help
```

可选 — 全局链接（安装后可直接使用 `bac` 命令）：

```bash
pnpm --filter @buildmate/cli link --global
bac help
```

## 快速上手

```bash
# 设置 Token（加密存储到 ~/.buildagentcli/config.json）
bac auth:token:set gitlab glpat-xxxxxxxxxx -d "GitLab Token"

# 设置配置
bac config:set registry https://npm.example.com

# 构建项目
bac build

# 部署到生产环境
bac deploy --env production

# 创建前端项目脚手架
bac fe:scaffold my-app --template vue
```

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
| 模块 | `module:list` | 列出已安装模块 |
| | `module:install` | 安装命令模块 |
| | `module:uninstall` | 卸载命令模块 |
| 核心 | `build` | 构建项目 |
| | `deploy` | 部署项目 |
| | `test` | 运行测试 |
| 前端 | `fe:scaffold` | 创建前端脚手架 |
| | `fe:lint` | 前端代码检查 |
| 开发 | `dev:create-module` | 创建新命令模块 |
| 其他 | `update` | 更新 CLI 和模块 |
| | `help` | 查看帮助 |

## 项目结构

```
build-agent-cli/
├── packages/
│   ├── shared/              # 共享库（Logger、Spinner、ScriptRunner 等）
│   ├── cli/                 # CLI 入口（auth、config、module 命令）
│   ├── commands-core/       # 核心命令（build、deploy、test）
│   ├── commands-frontend/   # 前端部门命令（fe:scaffold、fe:lint）
│   └── plugin-template/     # 新模块脚手架模板
├── .github/workflows/       # CI/CD
└── pnpm-workspace.yaml      # Monorepo 配置
```

## 更多文档

- [使用手册](docs/usage.md) — 完整命令参考、配置说明、常见场景
- [开发指南](CONTRIBUTING.md) — 如何开发新模块、构建测试流程、提交规范

## License

MIT
```

- [ ] **Step 2: 验证 README 渲染**

Run: `cat README.md | head -5`
Expected: 显示 `# BuildAgentCLI` 标题

- [ ] **Step 3: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add README.md
git commit -m "docs: add README with quick start and command overview"
```

---

## Task 2: docs/usage.md

**Files:**
- Create: `docs/usage.md`

- [ ] **Step 1: Write docs/usage.md**

```markdown
# BuildAgentCLI 使用手册

完整命令参考和配置说明。

> 命令行工具别名为 `bac`，也可使用全名 `buildagentcli`。

---

## 认证管理

BuildAgentCLI 使用 Token 机制访问外部系统（如 GitLab、Kubernetes 等）。Token 使用 AES-256-GCM 加密存储，支持管理多个命名 Token。

### auth:login — 交互式登录

交互式设置默认 Token，会提示输入 Token 值和描述。

```bash
bac auth:login
# 输入 Token: ********
# 描述（可选）: My GitLab Token
# Token saved successfully.
```

### auth:logout — 清除所有 Token

移除所有已存储的 Token。

```bash
bac auth:logout
# All tokens removed.
```

### auth:status — 查看认证状态

显示当前已配置的所有 Token 名称和描述。

```bash
bac auth:status
# Authenticated with the following tokens:
#   default: My GitLab Token
```

### auth:token:set — 设置命名 Token

设置一个指定名称的 Token，用于不同系统或环境的凭证管理。

```bash
# 基本用法
bac auth:token:set gitlab glpat-xxxxxxxxxx

# 带描述
bac auth:token:set k8s my-k8s-token -d "Kubernetes access"
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | Token 名称（如 `gitlab`、`k8s`） |
| `value` | 是 | Token 值 |

**选项：**

| 选项 | 说明 |
|------|------|
| `-d, --description` | Token 描述 |

### auth:token:list — 列出 Token 名称

显示所有已配置的 Token 名称及描述。

```bash
bac auth:token:list
# Configured tokens:
#   gitlab — GitLab CI Token
#   k8s — Kubernetes access
```

### auth:token:remove — 删除指定 Token

```bash
bac auth:token:remove gitlab
# Token 'gitlab' removed.
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | 要删除的 Token 名称 |

---

## 配置管理

配置文件分为全局和项目两个层级：

| 文件 | 路径 | 用途 |
|------|------|------|
| 全局配置 | `~/.buildagentcli/config.json` | 用户级设置（Token、Registry 等） |
| 项目配置 | `<项目>/.buildagentcli.json` | 项目级默认值和模块配置 |

**配置优先级（从高到低）：**

1. 命令行参数（`--option`）
2. 项目配置（`.buildagentcli.json`）
3. 全局配置（`~/.buildagentcli/config.json`）
4. 默认值

### config:get — 获取配置值

支持点号路径访问嵌套配置。

```bash
# 获取简单值
bac config:get registry
# https://npm.example.com

# 获取嵌套值
bac config:get cache.ttl
# 3600

# 获取不存在的值
bac config:get nonexistent
# (not set)
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `key` | 是 | 配置键名（支持 `cache.ttl` 等点号路径） |

### config:set — 设置配置值

自动解析布尔值（`true`/`false`）和数字。

```bash
# 设置 Registry
bac config:set registry https://npm.example.com

# 设置缓存过期时间（数字）
bac config:set cache.ttl 3600

# 设置布尔值
bac config:set cache.enabled true
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `key` | 是 | 配置键名（支持点号路径） |
| `value` | 是 | 配置值（自动解析类型） |

**支持的配置项：**

| 键名 | 类型 | 说明 |
|------|------|------|
| `registry` | string | npm Registry URL |
| `cache.ttl` | number | 缓存过期时间（秒） |
| `cache.directory` | string | 缓存目录路径 |

---

## 模块管理

模块是按部门或功能划分的命令插件。每个模块提供一组相关的命令。

### 内置模块

以下模块随 CLI 一起安装，无需手动安装：

| 模块 | 命令前缀 | 说明 |
|------|----------|------|
| `@buildmate/commands-core` | `build`, `deploy`, `test` | 核心构建/部署/测试命令 |
| `@buildmate/commands-frontend` | `fe` | 前端部门命令 |

### 外部模块安装来源

- **npm 包**：`bac module:install @buildmate/commands-infra`
- **本地路径**：`bac module:install ./packages/commands-infra`
- **Git URL**：`bac module:install git+https://github.com/org/commands-infra.git`

### module:list — 列出已安装模块

```bash
bac module:list
# Installed modules:
#
#   @buildmate/commands-core          v0.1.0  (builtin)
#   @buildmate/commands-frontend      v0.1.0  (builtin)
#
# 2 module(s) installed
```

### module:install — 安装命令模块

```bash
# 从 npm 安装
bac module:install @buildmate/commands-infra

# 从本地路径安装
bac module:install ./packages/commands-infra

# 开发模式（从源码加载，修改即时生效）
bac module:install ./packages/commands-infra --dev
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | npm 包名、本地路径或 Git URL |

**选项：**

| 选项 | 说明 |
|------|------|
| `-d, --dev` | 开发模式，从源码加载 |

### module:uninstall — 卸载命令模块

```bash
bac module:uninstall @buildmate/commands-infra
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | 要卸载的模块名称 |

---

## 核心命令

### build — 构建项目

```bash
# 开发构建
bac build

# 生产构建
bac build --production

# 构建 Docker 镜像
bac build --docker

# 详细输出
bac build --verbose
```

**选项：**

| 选项 | 说明 |
|------|------|
| `-p, --production` | 生产环境构建 |
| `-d, --docker` | 构建 Docker 镜像 |
| `-v, --verbose` | 显示详细输出 |

### deploy — 部署项目

```bash
# 部署到 staging（默认）
bac deploy

# 部署到指定环境
bac deploy --env production

# 指定目标
bac deploy k8s-cluster --env production

# 预览（不实际执行）
bac deploy --dry-run
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `target` | 否 | 部署目标 |

**选项：**

| 选项 | 说明 |
|------|------|
| `-e, --env` | 部署环境（默认 `staging`） |
| `--dry-run` | 仅显示将要部署的内容，不实际执行 |
| `-v, --verbose` | 显示详细输出 |

### test — 运行测试

```bash
# 运行测试
bac test

# Watch 模式
bac test --watch

# 生成覆盖率报告
bac test --coverage
```

**选项：**

| 选项 | 说明 |
|------|------|
| `-w, --watch` | 监听模式运行测试 |
| `-c, --coverage` | 生成覆盖率报告 |
| `-v, --verbose` | 显示详细输出 |

---

## 前端命令

### fe:scaffold — 创建前端脚手架

使用预置模板创建前端项目。

```bash
# 创建 React 项目（默认模板）
bac fe:scaffold my-app

# 创建 Vue 项目
bac fe:scaffold my-app --template vue

# 创建原生项目
bac fe:scaffold my-app --template vanilla
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `name` | 是 | 项目名称 |

**选项：**

| 选项 | 说明 |
|------|------|
| `-t, --template` | 项目模板（`react` / `vue` / `vanilla`，默认 `react`） |

### fe:lint — 前端代码检查

```bash
# 运行检查
bac fe:lint

# 自动修复
bac fe:lint --fix
```

**选项：**

| 选项 | 说明 |
|------|------|
| `--fix` | 自动修复问题 |
| `-v, --verbose` | 显示详细输出 |

---

## 开发工具

### dev:create-module — 创建新命令模块

交互式向导，从模板生成新的命令模块。

```bash
bac dev:create-module
```

向导会依次提示：

| 提示项 | 示例 | 说明 |
|--------|------|------|
| 模块名称 | `commands-infra` | 只允许小写字母、数字和连字符 |
| 部门标识 | `infra` | 只允许小写字母和数字 |
| 显示名称 | `Infrastructure Department` | 模块的人类可读名称 |
| 模块描述 | `基础设施部门命令` | 模块功能描述 |
| 命令前缀 | `infra` | 默认与部门标识相同 |
| 包含脚本 | `y/n` | 是否需要 Shell/Python 脚本目录 |

**生成后的下一步操作：**

```bash
cd packages/<模块名>
# 编辑 src/commands/ 下的命令文件
pnpm install
pnpm build
# 测试
node packages/cli/bin/run.js <前缀>:hello
```

---

## 常见场景

### 新人入职

```bash
# 1. 克隆并安装
git clone <repo-url> && cd build-agent-cli
pnpm install && pnpm build

# 2. 设置认证
bac auth:token:set gitlab <your-token> -d "GitLab Token"

# 3. 配置 Registry（如果使用私有 Registry）
bac config:set registry https://npm.example.com

# 4. 开始使用
bac build
bac deploy --env staging
```

### 部署项目到生产环境

```bash
bac build --production
bac deploy --env production
```

### 创建前端项目

```bash
bac fe:scaffold my-app --template vue
cd my-app
```

### 安装部门模块

```bash
# 从 npm 安装
bac module:install @buildmate/commands-infra

# 验证安装
bac module:list

# 使用新命令
bac infra:hello
```
```

- [ ] **Step 2: 验证文件**

Run: `ls D:/codes/BuildMate/build-agent-cli/docs/usage.md`
Expected: 文件存在

- [ ] **Step 3: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add docs/usage.md
git commit -m "docs: add usage manual with full command reference"
```

---

## Task 3: CONTRIBUTING.md

**Files:**
- Create: `CONTRIBUTING.md`

- [ ] **Step 1: Write CONTRIBUTING.md**

```markdown
# 开发指南

面向要开发新命令模块或贡献代码的各部门开发者。

---

## 开发环境准备

### 前置要求

- Node.js >= 18
- pnpm >= 10

### 克隆与安装

```bash
git clone <repo-url>
cd build-agent-cli
pnpm install
pnpm build
```

### 验证

```bash
# 运行全部测试（46 个）
pnpm test

# 验证 CLI
node packages/cli/bin/run.js help
```

---

## 项目结构详解

```
build-agent-cli/
├── packages/
│   ├── shared/                  # @buildmate/shared
│   │   └── src/
│   │       ├── types.ts         # 公共类型定义
│   │       ├── errors.ts        # 错误类型层级
│   │       ├── logger.ts        # Logger 日志工具
│   │       ├── spinner.ts       # Spinner 进度指示
│   │       ├── prompt.ts        # Prompt 交互输入
│   │       ├── script-runner.ts # ScriptRunner 脚本执行
│   │       ├── module-registry.ts # ModuleRegistry 模块注册
│   │       └── __tests__/       # 测试文件
│   │
│   ├── cli/                     # @buildmate/cli
│   │   ├── bin/
│   │   │   ├── run.js           # 生产入口
│   │   │   └── dev.js           # 开发入口
│   │   └── src/
│   │       ├── commands/        # 内置命令
│   │       │   ├── auth/        # 认证命令组
│   │       │   ├── config/      # 配置命令组
│   │       │   ├── module/      # 模块管理命令组
│   │       │   └── dev/         # 开发工具命令组
│   │       └── lib/             # 内部库（ConfigManager、AuthManager）
│   │
│   ├── commands-core/           # @buildmate/commands-core
│   │   └── src/commands/
│   │       ├── build.ts         # build 命令
│   │       ├── deploy.ts        # deploy 命令
│   │       └── test.ts          # test 命令
│   │
│   ├── commands-frontend/       # @buildmate/commands-frontend
│   │   └── src/
│   │       ├── commands/fe/
│   │       │   ├── scaffold.ts  # fe:scaffold 命令
│   │       │   └── lint.ts      # fe:lint 命令
│   │       └── scripts/
│   │           └── scaffold.sh  # 脚手架脚本
│   │
│   └── plugin-template/         # 脚手架模板
│       └── src/commands/
│           └── hello.ts         # 示例命令
│
├── .github/workflows/
│   ├── ci.yml                   # PR/push CI
│   └── release.yml              # Tag 发布
│
├── package.json                 # Monorepo 根配置
├── pnpm-workspace.yaml          # pnpm 工作区
└── tsconfig.base.json           # 共享 TypeScript 配置
```

### 依赖关系

```
@buildmate/cli
  ├── @buildmate/shared
  ├── @buildmate/commands-core ──→ @buildmate/shared
  └── @buildmate/commands-frontend ──→ @buildmate/shared
```

所有包都依赖 `@buildmate/shared`，不互相依赖。

### 各包职责

| 包 | 职责 |
|----|------|
| `shared` | 公共类型、工具类（Logger、Spinner、Prompt、ScriptRunner、ModuleRegistry） |
| `cli` | CLI 入口，内置认证、配置、模块管理命令 |
| `commands-core` | 核心公共命令（build、deploy、test） |
| `commands-frontend` | 前端部门命令示例 |
| `plugin-template` | 新模块的脚手架模板 |

---

## 创建新模块

### 使用向导创建

```bash
bac dev:create-module
```

向导会依次提示：模块名称、部门标识、显示名称、描述、命令前缀、是否包含脚本。

### 生成的文件

向导执行后会在 `packages/` 下生成新目录，结构如下：

```
packages/commands-<名称>/
├── package.json      # 包配置（含 oclif 命令发现配置）
├── module.json       # 模块元数据
├── tsconfig.json     # TypeScript 配置
├── tsup.config.ts    # 构建配置
└── src/
    └── commands/
        └── <前缀>/
            └── hello.ts  # 示例命令
```

**module.json 结构说明：**

```json
{
  "id": "@buildmate/commands-<名称>",
  "name": "<显示名称>",
  "department": "<部门标识>",
  "version": "0.1.0",
  "description": "<描述>",
  "topics": ["<前缀>"],
  "scripts": { "builtin": ["scripts/*.sh"] },
  "dependencies": {}
}
```

| 字段 | 说明 |
|------|------|
| `id` | npm 包名，必须以 `@buildmate/commands-` 开头 |
| `department` | 部门标识，用于模块归类 |
| `topics` | 命令前缀列表，对应 oclif topic |
| `scripts.builtin` | 内置脚本文件匹配模式 |
| `dependencies` | 外部运行时依赖（如 `shell: "bash"`） |

### 编写第一个命令

向导生成的 `hello.ts` 是一个最简单的命令。以它为模板编写实际命令：

```typescript
// src/commands/infra/deploy-env.ts
import { Command, Flags } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class InfraDeployEnv extends Command {
  static description = '部署环境到基础设施'

  static examples = [
    '<%= config.bin %> infra:deploy-env production',
  ]

  static args = {
    env: Args.string({ description: '环境名称', required: true }),
  }

  static flags = {
    verbose: Flags.boolean({ description: '显示详细输出', char: 'v' }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(InfraDeployEnv)
    const spinner = new Spinner(`部署 ${args.env} 环境...`)
    spinner.start()
    // 在这里实现实际逻辑
    spinner.succeed(`${args.env} 环境部署完成。`)
  }
}
```

文件路径决定命令名称。上面的文件位于 `src/commands/infra/deploy-env.ts`，对应命令 `infra:deploy-env`。

---

## 命令开发规范

### Oclif Command 结构

每个命令是一个继承 `Command` 的类，包含以下部分：

```typescript
import { Command, Args, Flags } from '@oclif/core'

export default class MyCommand extends Command {
  // 命令描述（显示在帮助信息中）
  static description = '命令的简短描述'

  // 使用示例（显示在帮助信息中）
  static examples = [
    '<%= config.bin %> topic:command',
    '<%= config.bin %> topic:command --flag value',
  ]

  // 位置参数
  static args = {
    name: Args.string({ description: '参数说明', required: true }),
  }

  // 选项标志
  static flags = {
    output: Flags.string({ description: '输出格式', char: 'o' }),
    verbose: Flags.boolean({ description: '详细输出', char: 'v' }),
  }

  // 命令执行逻辑
  public async run(): Promise<void> {
    const { args, flags } = await this.parse(MyCommand)
    // 实现命令逻辑
  }
}
```

### 命名规范

命令使用 `topic:subtopic:action` 格式，由文件路径决定：

| 文件路径 | 命令 |
|----------|------|
| `src/commands/infra/deploy.ts` | `infra:deploy` |
| `src/commands/infra/db/migrate.ts` | `infra:db:migrate` |
| `src/commands/fe/lib/publish.ts` | `fe:lib:publish` |

规则：
- **topic** = 部门或功能域（如 `infra`、`fe`）
- **subtopic** = 子分类，可选（如 `db`、`lib`）
- **action** = 具体操作（如 `deploy`、`migrate`、`publish`）

### 使用共享库（@buildmate/shared）

所有模块都可以使用共享库提供的工具：

**Logger — 日志输出**

```typescript
import { Logger } from '@buildmate/shared'

const logger = new Logger({ verbose: true })
logger.info('普通信息')
logger.success('操作成功')  // 绿色
logger.warn('警告信息')     // 黄色
logger.error('错误信息')    // 红色
logger.debug('调试信息')    // 灰色（仅 verbose 模式显示）
```

**Spinner — 进度指示**

```typescript
import { Spinner } from '@buildmate/shared'

const spinner = new Spinner('加载中...')
spinner.start()
// ... 执行操作
spinner.succeed('操作完成')   // ✔ 显示成功
spinner.fail('操作失败')      // ✖ 显示失败
spinner.warn('部分完成')      // ⚠ 显示警告
spinner.updateText('新提示')  // 更新提示文字
spinner.stop()                // 停止（无状态图标）
```

**Prompt — 交互式输入**

```typescript
import { Prompt } from '@buildmate/shared'

// 文本输入
const name = await Prompt.input({ message: '项目名称：' })

// 确认
const confirmed = await Prompt.confirm({ message: '确认删除？', default: false })

// 选择
const env = await Prompt.select({
  message: '选择环境：',
  choices: [
    { name: 'staging', value: 'staging' },
    { name: 'production', value: 'production' },
  ],
})

// 密码输入（不显示输入内容）
const token = await Prompt.password({ message: '输入 Token：' })
```

**ScriptRunner — 执行脚本**

```typescript
import { ScriptRunner } from '@buildmate/shared'

const runner = new ScriptRunner()

// 执行 Shell 脚本
const result = await runner.run({
  type: 'shell',
  path: './scripts/deploy.sh',
  args: ['production'],
  cwd: process.cwd(),
  env: { DEPLOY_ENV: 'production' },
  timeout: 60000,  // 超时时间（毫秒）
})

// 执行 Python 脚本
const pyResult = await runner.run({
  type: 'python',
  path: './scripts/analyze.py',
  args: ['--format', 'json'],
})

// result.exitCode — 退出码
// result.stdout — 标准输出
// result.stderr — 标准错误
```

### 调用脚本的模式

当命令需要执行 Shell 或 Python 脚本时：

1. **脚本位置**：放在 `src/scripts/` 目录下
2. **在 module.json 中声明**：`"scripts": { "builtin": ["scripts/*.sh"] }`
3. **在命令中通过 ScriptRunner 调用**

```typescript
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// 获取脚本路径（相对于当前命令文件）
private getScriptPath(scriptName: string): string {
  const thisDir = dirname(fileURLToPath(import.meta.url))
  return join(thisDir, '..', '..', 'scripts', scriptName)
}
```

---

## 构建与测试

### 构建

```bash
# 全量构建（推荐，自动按依赖顺序）
pnpm build

# 单包构建
pnpm --filter @buildmate/commands-core build
pnpm --filter @buildmate/shared build

# 清理构建产物
pnpm clean
```

### 测试

```bash
# 全量测试
pnpm test

# 单包测试
pnpm --filter @buildmate/shared test
pnpm --filter @buildmate/cli test

# Watch 模式
pnpm --filter @buildmate/shared test:watch
pnpm --filter @buildmate/cli test:watch
```

### 编写测试

测试文件放在 `src/__tests__/` 目录下，使用 [Vitest](https://vitest.dev/) 框架：

```typescript
// src/__tests__/commands/my-command.test.ts
import { describe, it, expect } from 'vitest'

describe('MyCommand', () => {
  it('should work correctly', () => {
    expect(1 + 1).toBe(2)
  })
})
```

文件匹配模式：`**/*.{test,spec}.?(c|m)[jt]s?(x)`

### 本地调试

```bash
# 使用开发入口（development 模式，自动加载未构建的命令）
node packages/cli/bin/dev.js infra:hello

# 使用生产入口（需要先 build）
node packages/cli/bin/run.js infra:hello

# 如果已全局链接
bac infra:hello
```

---

## 提交规范

使用 [Conventional Commits](https://www.conventionalcommits.org/) 格式：

```
<type>(<scope>): <description>
```

### 类型（type）

| 类型 | 说明 |
|------|------|
| `feat` | 新功能 |
| `fix` | 修复 Bug |
| `docs` | 文档变更 |
| `chore` | 构建/工具变更 |
| `refactor` | 代码重构（不改变行为） |
| `test` | 测试变更 |
| `ci` | CI/CD 变更 |

### 范围（scope）

使用包名作为范围：

| 范围 | 包 |
|------|------|
| `shared` | `@buildmate/shared` |
| `cli` | `@buildmate/cli` |
| `commands-core` | `@buildmate/commands-core` |
| `commands-frontend` | `@buildmate/commands-frontend` |

### 示例

```bash
git commit -m "feat(commands-infra): add infra:deploy-env command"
git commit -m "fix(shared): handle timeout in ScriptRunner"
git commit -m "docs: update usage manual"
git commit -m "chore: upgrade dependencies"
```
```

- [ ] **Step 2: 验证文件**

Run: `cat D:/codes/BuildMate/build-agent-cli/CONTRIBUTING.md | head -5`
Expected: 显示 `# 开发指南` 标题

- [ ] **Step 3: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add CONTRIBUTING.md
git commit -m "docs: add contributing guide with module development workflow"
```

---

## Task 4: 最终验证

- [ ] **Step 1: 验证三个文件都存在**

```bash
cd D:/codes/BuildMate/build-agent-cli
ls -la README.md docs/usage.md CONTRIBUTING.md
```

Expected: 三个文件都存在

- [ ] **Step 2: 验证内部链接正确**

检查 README.md 中的相对链接 `[使用手册](docs/usage.md)` 和 `[开发指南](CONTRIBUTING.md)` 指向正确的文件。

- [ ] **Step 3: 验证命令与源码一致**

抽查 3 个命令的参数和 flag 是否与源码匹配：
- `bac help` 输出的命令列表应与 README 命令概览表一致
- `auth:token:set` 的 args 和 flags 与源码 `packages/cli/src/commands/auth/token/set.ts` 一致
- `build` 的 flags 与源码 `packages/commands-core/src/commands/build.ts` 一致

- [ ] **Step 4: 确认 git 状态**

```bash
cd D:/codes/BuildMate/build-agent-cli
git log --oneline -3
```

Expected: 看到 3 个 docs 提交
