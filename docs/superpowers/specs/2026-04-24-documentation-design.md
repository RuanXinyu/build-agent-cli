# BuildAgentCLI 文档设计

**目标：** 编写 3 份中文文档（README.md、docs/usage.md、CONTRIBUTING.md），让各部门开发者能快速上手使用 CLI，也能独立开发新命令模块。

**读者：** 企业内部各部门开发者（前端、后端、基础设施等），技术背景参差不齐。

**语言：** 中文

---

## 文档 1: README.md

**定位：** 第一个看到的文件，5 分钟内能上手。

### 大纲

1. **项目介绍**
   - BuildAgentCLI 是什么：企业内部工具链平台，统一管理构建/部署/测试等工具命令
   - 核心特性：多部门插件架构、Token 加密存储、Shell/Python 脚本集成、交互式脚手架

2. **快速安装**
   - 前置要求：Node.js >= 18、pnpm >= 10、Git
   - 四步操作：clone → pnpm install → pnpm build → 验证（node packages/cli/bin/run.js help）
   - 全局链接：pnpm --filter @buildmate/cli link --global（可选，使用 bac 命令）

3. **快速上手**
   - 3 个最常用操作：
     - `bac auth:token:set gitlab <your-token> -d "GitLab Token"`
     - `bac config:set registry https://npm.example.com`
     - `bac build` / `bac deploy` / `bac fe:scaffold my-app`

4. **命令概览**
   - 按 topic 分组表格：
     - 认证：auth:login, auth:logout, auth:status, auth:token:set, auth:token:list, auth:token:remove
     - 配置：config:get, config:set
     - 模块：module:list, module:install, module:uninstall
     - 构建/部署/测试：build, deploy, test
     - 前端：fe:scaffold, fe:lint
     - 开发：dev:create-module
     - 其他：update, help, plugins
   - 每个命令一行描述，不展开参数

5. **项目结构**
   - packages/ 目录树
   - 一句话说明每个包的职责

6. **更多文档**
   - [使用手册](docs/usage.md) — 完整命令参考和配置说明
   - [开发指南](CONTRIBUTING.md) — 如何开发新模块和贡献代码

7. **License** — MIT

**篇幅：** 约 150 行

---

## 文档 2: docs/usage.md

**定位：** 完整使用手册，CLI 使用者遇到问题来查。

### 大纲

1. **认证管理**
   - Token 机制说明：AES-256-GCM 加密存储，按名称管理多个 token
   - auth:login — 交互式登录
   - auth:logout — 清除所有 token
   - auth:status — 查看认证状态
   - auth:token:set — 设置命名 token（命令 + 示例）
   - auth:token:list — 列出 token 名称
   - auth:token:remove — 删除指定 token

2. **配置管理**
   - 配置文件位置：
     - 全局：`~/.buildagentcli/config.json`
     - 项目：`<project>/.buildagentcli.json`
   - 分层机制：CLI 参数 > 项目配置 > 全局配置 > 默认值
   - config:get — 获取配置（支持点号路径如 `cache.ttl`）
   - config:set — 设置配置（自动解析布尔值和数字）
   - 支持的配置项列表

3. **模块管理**
   - 什么是模块：命令插件，按部门/功能划分
   - 内置模块：commands-core、commands-frontend
   - 外部模块：从 npm / 本地路径 / Git URL 安装
   - module:list — 列出已安装模块
   - module:install — 安装模块（含 --dev 开发模式）
   - module:uninstall — 卸载模块

4. **核心命令**
   - build — 构建项目（flags: --production, --docker, --verbose）
   - deploy — 部署项目（args: target, flags: --env, --dry-run, --verbose）
   - test — 运行测试（flags: --watch, --coverage, --verbose）
   - 每个命令附完整示例

5. **前端命令**
   - fe:scaffold — 创建前端脚手架（args: name, flags: --template react/vue/vanilla）
   - fe:lint — 前端 lint（flags: --fix, --verbose）

6. **开发工具**
   - dev:create-module — 交互式模块创建向导
   - 提示项说明：模块名、部门标识、显示名称、描述、topic 前缀、是否包含脚本
   - 生成后的下一步操作

7. **常见场景**
   - 新人入职：安装 → 设置 token → 配置 registry → 开始使用
   - 部署项目：`bac build --production` → `bac deploy production --env production`
   - 创建前端项目：`bac fe:scaffold my-app --template vue`
   - 安装部门模块：`bac module:install @buildmate/commands-infra`

**篇幅：** 约 300 行

---

## 文档 3: CONTRIBUTING.md

**定位：** 面向要开发新模块或贡献代码的各部门开发者。

### 大纲

1. **开发环境准备**
   - 前置要求：Node.js >= 18、pnpm >= 10
   - 克隆与安装：git clone → pnpm install
   - 构建顺序：`pnpm build`（自动按依赖顺序）
   - 验证：`pnpm test` + `node packages/cli/bin/run.js help`

2. **项目结构详解**
   - 目录树展示全部 5 个包
   - 依赖关系图：cli → shared, commands-core → shared, commands-frontend → shared
   - 每个包的职责说明

3. **创建新模块（完整流程）**
   - 步骤 1：运行 `bac dev:create-module`
   - 步骤 2：填写交互信息（模块名、部门标识等）
   - 步骤 3：生成的文件说明
     - package.json — 包名、依赖、oclif 配置
     - module.json — 模块元数据（id、department、topics、scripts）
     - tsup.config.ts — 构建配置
     - src/commands/ — 命令目录
   - 步骤 4：编写第一个命令
     - 完整代码示例（Hello 命令）
     - 代码解析：description、args、flags、run()
   - 步骤 5：注册到 CLI（dev:create-module 自动完成）

4. **命令开发规范**
   - Oclif Command 基本结构
     - `static description` — 命令描述
     - `static examples` — 使用示例
     - `static args` — 位置参数定义
     - `static flags` — 选项标志定义
     - `async run()` — 命令执行逻辑
   - 命名规范：topic:subtopic:action
     - topic = 部门或功能域
     - subtopic = 子分类（可选）
     - action = 具体操作
   - 使用共享库（@buildmate/shared）
     - Logger：日志输出（info/success/warn/error/debug）
     - Spinner：进度指示
     - Prompt：交互式输入（input/confirm/select/password）
     - ScriptRunner：执行 Shell/Python 脚本
   - 调用脚本的模式
     - 脚本放在 `src/scripts/` 目录
     - 在 module.json 的 scripts.builtin 中声明
     - 命令中通过 ScriptRunner 调用

5. **构建与测试**
   - 单包构建：`pnpm --filter @buildmate/commands-xxx build`
   - 全量构建：`pnpm build`
   - 编写测试
     - 测试文件放在 `src/__tests__/`
     - 使用 vitest
     - 简单测试示例
   - 运行测试：`pnpm test` / `pnpm --filter <pkg> test`
   - Watch 模式：`pnpm --filter <pkg> test:watch`
   - 本地调试：`node packages/cli/bin/dev.js <command>` 或 `bin/dev.js <command>`

6. **提交规范**
   - Conventional Commits 格式
   - 类型前缀：feat, fix, docs, chore, refactor, test, ci
   - 范围：包名（如 `feat(commands-core): ...`）
   - commit message 示例

**篇幅：** 约 350 行
