# 包结构重构设计

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 精简 monorepo 包结构，移除不再需要的核心命令包，重命名模板和前端命令包以反映实际用途。

**Scope:** 纯结构重构，不新增功能。

---

## 变更清单

### 1. 重命名 `plugin-template` → `commands-template`

目录名从 `packages/plugin-template/` 改为 `packages/commands-template/`。

需更新引用：
- `packages/cli/src/commands/cli/plugins/create.ts` — 模板路径 `'plugin-template'` → `'commands-template'`，错误消息同步更新

### 2. 删除 `packages/commands-core/`

整个目录移除。该包提供 `build`、`deploy`、`test` 三个命令，全部删除。

需清理 `packages/cli/package.json`：
- `dependencies` 中移除 `"@buildmate/commands-core": "workspace:*"`
- `oclif.plugins` 数组中移除 `"@buildmate/commands-core"`
- `oclif.topics` 中移除 `build`、`deploy`、`test` 三个 topic

### 3. 重命名 `commands-frontend` → `commands-cloudbuild`

#### 目录和包名

- 目录：`packages/commands-frontend/` → `packages/commands-cloudbuild/`
- npm 包名：`@buildmate/commands-frontend` → `@buildmate/commands-cloudbuild`

#### 命令变更

- 前缀从 `fe:` 改为 `cloudbuild:`
- `fe:scaffold` → `cloudbuild:scaffold`（保留，文件从 `src/commands/fe/scaffold.ts` 移到 `src/commands/cloudbuild/scaffold.ts`）
- `fe:lint` → 删除
- 删除 `src/scripts/scaffold.sh`（如果 scaffold 命令未引用则一并清理）

#### 需更新的文件

| 文件 | 变更 |
|------|------|
| `packages/cli/package.json` | dependencies 和 oclif.plugins 中 `@buildmate/commands-frontend` → `@buildmate/commands-cloudbuild`；topics 中 `fe` → `cloudbuild`，移除 `fe:lib` |
| `packages/commands-cloudbuild/package.json` | `name` 字段更新 |
| `packages/commands-cloudbuild/module.json` | `id`、`department`、`topics` 更新 |
| `packages/commands-cloudbuild/src/commands/` | 目录 `fe/` → `cloudbuild/`，删除 `lint.ts` |

---

## 文档更新

以下用户文档需要同步更新：

| 文档 | 变更 |
|------|------|
| `README.md` | 删除 build/deploy/test 命令行、更新项目结构树、命令表移除核心和前端组、添加 cloudbuild 组 |
| `docs/usage.md` | 删除核心命令和前端命令章节、添加 cloudbuild:scaffold 命令文档、更新内置插件表 |
| `CONTRIBUTING.md` | 更新项目结构树、依赖关系图、包职责表、commit scope 表 |

`docs/superpowers/` 下的历史设计文档和计划文档属于归档记录，不做修改。

---

## 锁文件

目录重命名和删除后执行 `pnpm install` 重新生成 `pnpm-lock.yaml`。

---

## 最终包结构

```
packages/
├── shared/                  # @buildmate/shared
├── cli/                     # @buildmate/cli
├── commands-cloudbuild/     # @buildmate/commands-cloudbuild（cloudbuild:* 命令）
└── commands-template/       # 模板包（cli:plugins:create 脚手架源）
```
