# BuildAgentCLI 使用手册

完整命令参考和配置说明。

> 命令行工具别名为 `bac`，也可使用全名 `buildagentcli`。

---

## 认证管理

BuildAgentCLI 使用 Token 机制访问外部系统（如 GitLab、Kubernetes 等）。Token 使用 AES-256-GCM 加密存储，支持管理多个命名 Token。

### cli:auth:login — 交互式登录

交互式设置默认 Token，会提示输入 Token 值和描述。

```bash
bac cli:auth:login
# 输入 Token: ********
# 描述（可选）: My GitLab Token
# Token saved successfully.
```

### cli:auth:logout — 清除所有 Token

移除所有已存储的 Token。

```bash
bac cli:auth:logout
# All tokens removed.
```

### cli:auth:status — 查看认证状态

显示当前已配置的所有 Token 名称和描述。

```bash
bac cli:auth:status
# Authenticated with the following tokens:
#   default: My GitLab Token
```

### cli:auth:token:set — 设置命名 Token

设置一个指定名称的 Token，用于不同系统或环境的凭证管理。

```bash
# 基本用法
bac cli:auth:token:set gitlab glpat-xxxxxxxxxx

# 带描述
bac cli:auth:token:set k8s my-k8s-token -d "Kubernetes access"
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

### cli:auth:token:list — 列出 Token 名称

显示所有已配置的 Token 名称及描述。

```bash
bac cli:auth:token:list
# Configured tokens:
#   gitlab — GitLab CI Token
#   k8s — Kubernetes access
```

### cli:auth:token:remove — 删除指定 Token

```bash
bac cli:auth:token:remove gitlab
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

### cli:config:get — 获取配置值

支持点号路径访问嵌套配置。

```bash
# 获取简单值
bac cli:config:get registry
# https://npm.example.com

# 获取嵌套值
bac cli:config:get cache.ttl
# 3600

# 获取不存在的值
bac cli:config:get nonexistent
# (not set)
```

**参数：**

| 参数 | 必填 | 说明 |
|------|------|------|
| `key` | 是 | 配置键名（支持 `cache.ttl` 等点号路径） |

### cli:config:set — 设置配置值

自动解析布尔值（`true`/`false`）和数字。

```bash
# 设置 Registry
bac cli:config:set registry https://npm.example.com

# 设置缓存过期时间（数字）
bac cli:config:set cache.ttl 3600

# 设置布尔值
bac cli:config:set cache.enabled true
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
| `-i, --interactive` | 交互选择版本 |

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

### cli:dev:create-module — 创建新命令模块

交互式向导，从模板生成新的命令模块。

```bash
bac cli:dev:create-module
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
bac cli:auth:token:set gitlab <your-token> -d "GitLab Token"

# 3. 配置 Registry（如果使用私有 Registry）
bac cli:config:set registry https://npm.example.com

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

### 安装部门插件

```bash
# 从 npm 安装
bac cli:plugins:install @buildmate/commands-infra

# 验证安装
bac cli:plugins:list

# 使用新命令
bac infra:hello
```
