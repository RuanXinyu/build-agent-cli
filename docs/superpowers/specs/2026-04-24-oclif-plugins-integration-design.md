# Oclif 插件集成设计

**目标：** 整合官方 Oclif 插件，删除自定义 module:* 和 update 命令，用 cli:plugins:* 封装插件管理，用 plugin-update 实现 CLI 自更新。

**读者：** 项目开发者

**语言：** 中文

---

## 背景

当前项目已有 8 个 oclif 官方插件在 package.json 中声明，但缺少 `@oclif/plugin-update`。同时存在自定义的 `module:*` 命令（封装 `plugins:*` + ModuleRegistry 追踪）和自定义 `update` 命令（封装 `plugins:update`）。

## 设计决策

1. **添加 `@oclif/plugin-update`** — 提供 CLI 自更新能力（从内部 S3 拉取新版本）
2. **删除自定义 `update` 命令** — 由 plugin-update 的 `update` 命令替代
3. **删除 `module:*` 命令** — 不再需要独立的模块管理封装
4. **删除 `ModuleRegistry`** — 随 module:* 命令一并移除
5. **创建 `cli:plugins:*` 命令组** — 封装 `@oclif/plugin-plugins` 的能力，对用户暴露统一的 cli: 前缀
6. **隐藏原生 `plugins:*` 命令** — 用户通过 cli:plugins:* 操作，不直接使用 plugins:*
7. **更新文档** — README.md、docs/usage.md、CONTRIBUTING.md

## 插件列表

最终安装的 9 个官方 oclif 插件：

| 插件 | 提供的命令/能力 | 备注 |
|------|----------------|------|
| `@oclif/plugin-help` | `help` | 已安装 |
| `@oclif/plugin-plugins` | `plugins:*`（底层，被 cli:plugins:* 封装） | 已安装 |
| `@oclif/plugin-not-found` | 命令未找到时的建议 | 已安装 |
| `@oclif/plugin-autocomplete` | Shell 自动补全 | 已安装 |
| `@oclif/plugin-commands` | `commands` 列出所有命令 | 已安装 |
| `@oclif/plugin-search` | `search` 搜索命令 | 已安装 |
| `@oclif/plugin-version` | `version` / `-v` | 已安装 |
| `@oclif/plugin-which` | `which` 显示命令来源插件 | 已安装 |
| `@oclif/plugin-update` | `update` CLI 自更新 | **新增** |

## 命令映射

### 删除的命令

| 原命令 | 文件 | 替代 |
|--------|------|------|
| `module:list` | `src/commands/module/list.ts` | `cli:plugins:list` |
| `module:install` | `src/commands/module/install.ts` | `cli:plugins:install` |
| `module:uninstall` | `src/commands/module/uninstall.ts` | `cli:plugins:uninstall` |
| `update` | `src/commands/update.ts` | `@oclif/plugin-update` 的 `update` |

### 新增的命令

| 命令 | 封装目标 | 说明 |
|------|----------|------|
| `cli:plugins:install` | `plugins:install` / `plugins:link` | 根据路径自动判断用 install 还是 link；支持 --dev 标记 |
| `cli:plugins:uninstall` | `plugins:uninstall` | 卸载插件 |
| `cli:plugins:list` | `plugins` | 列出已安装的插件 |
| `cli:plugins:link` | `plugins:link` | 链接本地插件用于开发 |
| `cli:plugins:update` | `plugins:update` | 更新所有已安装的插件 |

### 不变的命令

- `auth:*`（login, logout, status, token:set, token:list, token:remove）
- `config:*`（get, set）
- `dev:create-module`
- `build`, `deploy`, `test`（来自 commands-core）
- `fe:scaffold`, `fe:lint`（来自 commands-frontend）

## 配置变更

### packages/cli/package.json

**dependencies 新增：**
```json
"@oclif/plugin-update": "^4"
```

**oclif.plugins 新增：**
```json
"@oclif/plugin-update"
```

**oclif 新增 update 配置：**
```json
"update": {
  "s3": {
    "bucket": "<to-be-configured>"
  },
  "autoupdate": {
    "debounce": 7
  }
}
```

**oclif.topics 新增：**
```json
"cli": { "description": "CLI management commands" },
"cli:plugins": { "description": "Manage CLI plugins" }
```

**oclif.topics 删除：**
```json
"module": { ... }  // 移除
```

## 删除的文件

| 文件 | 原因 |
|------|------|
| `packages/cli/src/commands/module/list.ts` | 由 cli:plugins:list 替代 |
| `packages/cli/src/commands/module/install.ts` | 由 cli:plugins:install 替代 |
| `packages/cli/src/commands/module/uninstall.ts` | 由 cli:plugins:uninstall 替代 |
| `packages/cli/src/commands/update.ts` | 由 plugin-update 替代 |
| `packages/shared/src/module-registry.ts` | ModuleRegistry 随 module:* 一并移除 |
| `packages/shared/src/__tests__/module-registry.test.ts` | 对应测试 |
| `packages/shared/module.json`（如果存在） | ModuleRegistry 配置 |

## shared 包变更

### packages/shared/src/index.ts

移除 `ModuleRegistry` 的导出：
```typescript
// 删除这一行
export { ModuleRegistry } from './module-registry.js'
```

## 文档更新

### README.md
- 命令概览表中：移除 `module:*` 行，新增 `cli:plugins:*` 行，`update` 说明改为"更新 CLI"
- 移除 `update` 行中"更新 CLI 和模块"的描述

### docs/usage.md
- 删除"模块管理"章节
- 新增"插件管理"章节，涵盖 cli:plugins:* 命令
- "update"章节改为 plugin-update 的用法

### CONTRIBUTING.md
- 更新项目结构说明（移除 module-registry.ts）
- 更新模块创建后的操作说明（用 cli:plugins:link 替代 module:install --dev）

## 验证

1. `pnpm install && pnpm build` — 全部通过
2. `pnpm test` — 46 - 7 = 39 个测试通过（移除 ModuleRegistry 的 7 个测试）
3. `node packages/cli/bin/run.js help` — 显示 `cli` topic，不再显示 `module` topic
4. `node packages/cli/bin/run.js update --available` — plugin-update 生效
5. `node packages/cli/bin/run.js cli:plugins:list` — 列出已安装的插件
