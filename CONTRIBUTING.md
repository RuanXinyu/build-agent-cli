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
# 运行全部测试（39 个）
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
│   │       └── __tests__/       # 测试文件
│   │
│   ├── cli/                     # @buildmate/cli
│   │   ├── bin/
│   │   │   ├── run.js           # 生产入口
│   │   │   └── dev.js           # 开发入口
│   │   └── src/
│   │       ├── commands/
│   │       │   └── cli/         # 内置命令（cli:* 前缀）
│   │       │       ├── auth/    # 认证命令组（cli:auth:*）
│   │       │       ├── config/  # 配置命令组（cli:config:*）
│   │       │       ├── plugins/ # 插件管理命令组（cli:plugins:*）
│   │       │       └── dev/     # 开发工具命令组（cli:dev:*）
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
| `shared` | 公共类型、工具类（Logger、Spinner、Prompt、ScriptRunner） |
| `cli` | CLI 入口，内置认证、配置、插件管理命令 |
| `commands-core` | 核心公共命令（build、deploy、test） |
| `commands-frontend` | 前端部门命令示例 |
| `plugin-template` | 新模块的脚手架模板 |

---

## 创建新模块

### 使用向导创建

```bash
bac cli:dev:create-module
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
node packages/cli/bin/dev.js cli:auth:status

# 使用生产入口（需要先 build）
node packages/cli/bin/run.js cli:auth:status

# 如果已全局链接
bac cli:auth:status

# 链接新开发的模块（开发模式）
bac cli:plugins:link ./packages/commands-infra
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
