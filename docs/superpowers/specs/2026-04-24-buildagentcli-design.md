# BuildAgentCLI 设计文档

## 概述

BuildAgentCLI 是一个企业内部工具链CLI平台，支持公司 > 部门 > 小组三级命令组织，预计 >200 个命令。核心 + 可插拔模块架构，既支持命令内置在主仓库中，也支持通过npm包独立发布和安装。命令实现混合使用 Node.js、Shell 脚本和 Python 脚本。

**CLI名称：** `buildagentcli`（主命令）/ `bac`（短别名）

**技术栈：** Oclif + Inquirer + Picocolors + Ora + Execa

---

## 1. 仓库结构（pnpm Monorepo）

```
build-agent-cli/
├── package.json                    (monorepo root, pnpm workspace)
├── pnpm-workspace.yaml
├── tsconfig.base.json              (共享TS配置)
├── packages/
│   ├── cli/                        (核心CLI入口)
│   │   ├── package.json            (@buildmate/cli, bin: buildagentcli & bac)
│   │   ├── tsconfig.json
│   │   └── src/
│   │       ├── index.ts            (Oclif入口)
│   │       ├── commands/           (内置公共命令)
│   │       │   ├── auth.ts         (登录/token配置)
│   │       │   ├── config.ts       (配置管理)
│   │       │   ├── module.ts       (模块管理: list/install/uninstall)
│   │       │   └── update.ts       (自我更新)
│   │       ├── hooks/              (Oclif hooks)
│   │       │   └── init.ts         (初始化: 加载已安装模块)
│   │       └── lib/
│   │           ├── auth.ts         (鉴权逻辑)
│   │           ├── config.ts       (配置读写)
│   │           └── logger.ts       (日志封装 - picocolors + ora)
│   │
│   ├── shared/                     (共享工具库)
│   │   ├── package.json            (@buildmate/shared)
│   │   └── src/
│   │       ├── script-runner.ts    (统一脚本执行器: shell/python/node)
│   │       ├── module-registry.ts  (模块注册表)
│   │       ├── spinner.ts          (Ora封装)
│   │       ├── prompt.ts           (Inquirer封装)
│   │       └── types.ts            (共享类型定义)
│   │
│   ├── commands-core/              (内置公共命令集)
│   │   ├── package.json            (@buildmate/commands-core)
│   │   └── src/
│   │       └── commands/
│   │           ├── build.ts
│   │           ├── deploy.ts
│   │           └── test.ts
│   │
│   ├── commands-frontend/          (前端部门命令 - 内置示例)
│   │   ├── package.json            (@buildmate/commands-frontend)
│   │   └── src/
│   │       ├── commands/
│   │       └── scripts/            (部门内置脚本)
│   │
│   └── plugin-template/            (插件模板, 供新部门快速创建)
│       ├── package.json
│       └── src/
│           └── commands/
```

### 核心设计原则

1. **核心CLI (`@buildmate/cli`)** 只包含最基础的命令：auth、config、module管理、update，负责发现和加载其他模块。
2. **公共命令 (`@buildmate/commands-core`)** 作为Oclif插件内置在monorepo中，开发时通过workspace引用，发布时打包进CLI。
3. **部门命令**有两种存在形式：
   - **内置式**：放在 `packages/commands-xxx/` 中，通过pnpm workspace引用，最终打包进CLI。
   - **插件式**：发布到npm registry，用户通过 `bac module:install @buildmate/commands-xxx` 安装。

---

## 2. 命令组织与命名规范

### 命名格式

采用Oclif多级topic机制：`topic:subtopic:action`

```
# 公共命令
bac auth:login
bac auth:logout
bac auth:status
bac auth:token:set <name> <val>
bac auth:token:list
bac auth:token:remove <name>
bac config:get <key>
bac config:set <key> <val>
bac module:list
bac module:install <name>
bac module:uninstall <name>
bac update

# 公共业务命令
bac build [options]
bac deploy [options]
bac test [options]

# 部门命令
bac fe:scaffold <name>
bac fe:lint
bac be:api:generate <name>
bac be:db:migrate

# 小组级命令（三级topic）
bac fe:lib:publish
bac infra:env:create
bac infra:monitor:check
```

### 命令注册

在 `package.json` 中通过 `oclif.topics` 声明：

```json
{
  "oclif": {
    "commands": "./dist/commands",
    "topics": {
      "fe": { "description": "前端部门命令" },
      "fe:lib": { "description": "前端-组件库小组命令" }
    }
  }
}
```

### 模块元数据（module.json）

```json
{
  "id": "@buildmate/commands-frontend",
  "name": "前端部门命令集",
  "department": "frontend",
  "version": "1.0.0",
  "description": "前端部门工具命令",
  "topics": ["fe", "fe:lib"],
  "scripts": {
    "builtin": ["scripts/*.sh"],
    "remote": ["https://xxx/scripts"]
  },
  "dependencies": {
    "python": ">=3.8",
    "shell": "bash"
  }
}
```

---

## 3. 脚本执行引擎

### ScriptRunner 接口

```typescript
interface ScriptOptions {
  type: 'node' | 'shell' | 'python'
  path: string
  args?: string[]
  env?: Record<string, string>
  cwd?: string
  timeout?: number
}

interface ScriptResult {
  exitCode: number
  stdout: string
  stderr: string
}
```

### 三种脚本调用方式

**内置脚本（bundled）**

脚本文件放在命令模块的 `scripts/` 目录中，随模块分发。命令中通过 `this.getScriptPath('build.sh')` 解析实际路径后调用。

**远程脚本（remote）**

从 `module.json` 声明的远程地址下载到本地缓存后执行。缓存路径：`~/.buildagentcli/cache/scripts/@buildmate-commands-xxx/`。支持版本/哈希校验。

**Node脚本（inline）**

直接在TypeScript中实现的Oclif命令，不需要外部脚本文件。

### 外部依赖检查

执行脚本前检查依赖是否满足（如 `python >=3.8`、`bash` 可用），不满足时给出友好提示和安装指引。

### 执行过程可视化

```
⠋ 正在执行 build.sh --production...
  ✓ 脚本执行成功 (2.3s)

✗ 脚本执行失败 (exit code: 1)
  ├─ 命令: python3 optimize.py --target=prod
  ├─ 工作目录: /path/to/project
  └─ 错误输出:
    ImportError: No module named 'yaml'
  💡 提示: 请安装依赖 → pip install pyyaml
```

---

## 4. 模块管理系统

### 安装来源

```
bac module:install @buildmate/commands-frontend          # npm registry
bac module:install @buildmate/commands-frontend@1.2.0    # 指定版本
bac module:install ./local-commands-xxx                  # 本地路径
bac module:install git+https://git.example.com/cmds.git  # Git仓库
```

### 存储结构

```
~/.buildagentcli/
  config.json                 # 全局配置
  modules.json                # 已安装模块注册表
  cache/
    scripts/                  # 远程脚本缓存
  plugins/                    # Oclif插件安装目录
    node_modules/
      @buildmate/
        commands-infra/
```

### 模块注册表（modules.json）

```json
{
  "version": 1,
  "modules": [
    {
      "id": "@buildmate/commands-core",
      "version": "1.0.0",
      "source": "builtin",
      "installedAt": "2026-04-24T..."
    },
    {
      "id": "@buildmate/commands-infra",
      "version": "2.1.0",
      "source": "npm",
      "installedAt": "2026-04-20T..."
    }
  ]
}
```

### 内置模块 vs 插件模块

- **内置模块**：通过pnpm workspace硬依赖列在CLI的 `package.json` 中，Oclif自动发现。
- **插件模块**：通过Oclif的 `plugins:install` 安装到 `~/.buildagentcli/plugins/`，运行时动态加载。
- 对用户使用方式一致，只是安装来源不同。

---

## 5. 鉴权与配置体系

### 鉴权

Token不控制命令访问权限，用于命令访问外部系统时的凭证。

```
bac auth:login
bac auth:logout
bac auth:status
bac auth:token:set <name> <val>
bac auth:token:list
bac auth:token:remove <name>
```

### 多Token管理

```json
// ~/.buildagentcli/config.json
{
  "auth": {
    "tokens": {
      "default": {
        "value": "encrypted:xxx",
        "createdAt": "...",
        "description": "公司SSO Token"
      },
      "gitlab": {
        "value": "encrypted:xxx",
        "createdAt": "...",
        "description": "GitLab CI Token"
      },
      "k8s": {
        "value": "encrypted:xxx",
        "createdAt": "...",
        "description": "Kubernetes访问凭证"
      }
    }
  }
}
```

Token使用机器相关key加密存储，不以明文落盘。

### 命令中使用Token

```typescript
const token = await authManager.getToken('gitlab')

await runner.run({
  type: 'shell',
  path: 'deploy.sh',
  env: {
    BUILDAGENT_TOKEN: token,
    GITLAB_TOKEN: gitlabToken,
  }
})
```

### 配置分层

优先级从高到低：命令行参数 > 项目级配置 > 用户级配置 > 默认值

```
~/.buildagentcli/config.json            # 用户级全局配置
<project>/.buildagentcli.json           # 项目级配置（随项目提交到git）
命令行 --option                          # 最高优先级
```

---

## 6. 错误处理与开发体验

### 错误类型体系

```typescript
class BuildAgentError extends Error {
  constructor(
    message: string,
    public code: string,
    public exitCode: number,
    public suggestions?: string[]
  )
}

class AuthError extends BuildAgentError { ... }
class ModuleError extends BuildAgentError { ... }
class ScriptError extends BuildAgentError { ... }
class ConfigError extends BuildAgentError { ... }
```

### 错误输出分级

- 普通错误：简洁友好，附带修复建议
- 脚本执行错误：附带脚本路径、退出码、stderr上下文
- `--verbose` 模式：完整堆栈跟踪

### 日志与进度

```typescript
const logger = new Logger()
logger.info('开始构建...')      // 白色
logger.success('构建完成')      // 绿色
logger.warn('缓存已过期')       // 黄色
logger.error('构建失败')        // 红色
logger.debug('HTTP耗时 230ms')  // 灰色，仅 --verbose
```

基于Ora封装统一Spinner，支持多步骤和进度百分比。

### 模块脚手架

```
bac dev:create-module
```

交互式引导生成完整模块骨架：package.json、module.json、示例命令、TypeScript配置。

### 本地调试

```
bac module:install ./packages/commands-infra --dev
```

dev模式下命令每次执行直接从源码加载，修改即时生效。

---

## 7. 测试与工程配置

### 三层测试

1. **单元测试**（Vitest）：shared中的工具函数，mock execa调用
2. **命令集成测试**：使用Oclif的 `Command.test()` 验证参数解析、输出、退出码
3. **E2E测试**：完整CLI流程测试（安装/卸载模块、鉴权流程、脚本执行）

### 工程配置

**TypeScript**：共享 `tsconfig.base.json`，各包通过 `extends` 继承。

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "strict": true,
    "declaration": true,
    "sourceMap": true
  }
}
```

**构建**：tsup打包，支持内置脚本资源复制。

**pnpm workspace**：

```yaml
packages:
  - 'packages/*'
```

### CI/CD

```
.github/workflows/
  ci.yml        # PR: lint + typecheck + test
  release.yml   # tag触发: 发布npm包
```

---

## 8. 依赖清单与包关系

### 核心依赖

| 包名 | 用途 | 使用位置 |
|------|------|----------|
| `oclif` | CLI框架、命令发现、插件系统 | cli |
| `@inquirer/prompts` | 交互式提示 | shared |
| `picocolors` | 终端彩色输出 | shared |
| `ora` | Spinner进度指示 | shared |
| `execa` | 子进程执行 | shared |
| `tsup` | 构建打包 | 各模块 |
| `vitest` | 测试 | 各模块 |
| `machine-uuid` / `node:crypto` | Token加密密钥派生 | shared |

### 包依赖关系

```
@buildmate/cli
  ├── @buildmate/shared
  ├── @buildmate/commands-core
  └── @buildmate/commands-frontend  (内置部门命令)

@buildmate/commands-core
  └── @buildmate/shared

@buildmate/commands-frontend
  └── @buildmate/shared

@buildmate/shared
  └── (oclif, inquirer, picocolors, ora, execa)
```

所有业务逻辑依赖 `@buildmate/shared`，CLI入口只负责组装和启动。
