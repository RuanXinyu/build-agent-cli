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
bac cli:auth:token:set gitlab glpat-xxxxxxxxxx -d "GitLab Token"

# 设置配置
bac cli:config:set registry https://npm.example.com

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
| 核心 | `build` | 构建项目 |
| | `deploy` | 部署项目 |
| | `test` | 运行测试 |
| 前端 | `fe:scaffold` | 创建前端脚手架 |
| | `fe:lint` | 前端代码检查 |
| 开发 | `cli:dev:create-module` | 创建新命令模块 |
| 其他 | `update` | 更新 CLI 版本 |
| | `help` | 查看帮助 |
| | `autocomplete` | Shell 自动补全 |
| | `commands` | 列出所有命令 |
| | `search` | 搜索命令 |
| | `version` | 查看版本 |
| | `which` | 显示命令来源 |

## 项目结构

```
build-agent-cli/
├── packages/
│   ├── shared/              # 共享库（Logger、Spinner、ScriptRunner 等）
│   ├── cli/                 # CLI 入口（auth、config、cli:plugins 命令）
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
