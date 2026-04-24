# Phase 5: 开发体验与 CI/CD 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 添加 dev:create-module 脚手架命令、本地 dev 调试模式、以及 GitHub Actions CI/CD

**Architecture:** dev:create-module 通过 Inquirer 交互收集信息，从 plugin-template 复制并替换模板变量生成新模块。CI 使用 GitHub Actions，PR 时运行 lint + typecheck + test，tag 触发发布。

**Tech Stack:** @inquirer/prompts, node:fs, node:child_process, GitHub Actions

**Depends on:** Phase 1-4 完成

---

## Task 1: dev:create-module 脚手架命令

**Files:**
- Create: `packages/cli/src/commands/dev/create-module.ts`
- Modify: `packages/cli/package.json`（添加 dev topic）

- [ ] **Step 1: 编写 dev:create-module 命令**

```typescript
// packages/cli/src/commands/dev/create-module.ts
import { Command } from '@oclif/core'
import { join, resolve } from 'node:path'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { Prompt, Spinner } from '@buildmate/shared'

export default class DevCreateModule extends Command {
  static description = 'Scaffold a new command module from template'

  static examples = ['<%= config.bin %> dev:create-module']

  public async run(): Promise<void> {
    this.log('This wizard will help you create a new command module.\n')

    // Collect module information
    const moduleName = await Prompt.input({
      message: 'Module name (e.g., commands-infra):',
      validate: (value) => {
        if (!value.match(/^[a-z0-9-]+$/)) {
          return 'Name must be lowercase alphanumeric with hyphens'
        }
        return true
      },
    })

    const department = await Prompt.input({
      message: 'Department identifier (e.g., infra):',
      validate: (value) => {
        if (!value.match(/^[a-z0-9]+$/)) {
          return 'Identifier must be lowercase alphanumeric'
        }
        return true
      },
    })

    const displayName = await Prompt.input({
      message: 'Display name (e.g., Infrastructure Department):',
    })

    const description = await Prompt.input({
      message: 'Module description:',
    })

    const topicPrefix = await Prompt.input({
      message: 'Command topic prefix (e.g., infra):',
      default: department,
    })

    const hasScripts = await Prompt.confirm({
      message: 'Will this module include shell/python scripts?',
      default: false,
    })

    // Resolve paths
    const packagesDir = resolve(process.cwd(), 'packages')
    const templateDir = join(packagesDir, 'plugin-template')
    const targetDir = join(packagesDir, moduleName)

    if (!existsSync(templateDir)) {
      this.error('Plugin template not found at packages/plugin-template/')
      return
    }

    if (existsSync(targetDir)) {
      this.error(`Directory already exists: packages/${moduleName}`)
      return
    }

    const spinner = new Spinner('Generating module...')
    spinner.start()

    // Generate module from template
    const replacements: Record<string, string> = {
      PLACEHOLDER: department,
      'commands-PLACEHOLDER': `commands-${moduleName}`,
      '@buildmate/commands-PLACEHOLDER': `@buildmate/commands-${moduleName}`,
    }

    // Create target directory
    await mkdir(targetDir, { recursive: true })
    await mkdir(join(targetDir, 'src'), { recursive: true })
    await mkdir(join(targetDir, 'src', 'commands'), { recursive: true })

    // Process template files
    const templateFiles = [
      { src: 'package.json', dest: 'package.json' },
      { src: 'tsconfig.json', dest: 'tsconfig.json' },
      { src: 'tsup.config.ts', dest: 'tsup.config.ts' },
      { src: 'src/commands/hello.ts', dest: `src/commands/${topicPrefix}/hello.ts` },
    ]

    if (hasScripts) {
      await mkdir(join(targetDir, 'src', 'scripts'), { recursive: true })
    }

    for (const file of templateFiles) {
      const srcPath = join(templateDir, file.src)
      const destPath = join(targetDir, file.dest)

      if (!existsSync(srcPath)) continue

      let content = await readFile(srcPath, 'utf-8')
      for (const [placeholder, replacement] of Object.entries(replacements)) {
        content = content.replaceAll(placeholder, replacement)
      }

      // Ensure parent directory exists
      const destDir = join(destPath, '..')
      if (!existsSync(destDir)) {
        await mkdir(destDir, { recursive: true })
      }

      await writeFile(destPath, content, 'utf-8')
    }

    // Generate module.json
    const moduleJson = {
      id: `@buildmate/commands-${moduleName}`,
      name: displayName,
      department,
      version: '0.1.0',
      description,
      topics: [topicPrefix],
      scripts: hasScripts ? { builtin: ['scripts/*.sh'] } : {},
      dependencies: {},
    }
    await writeFile(
      join(targetDir, 'module.json'),
      JSON.stringify(moduleJson, null, 2),
      'utf-8'
    )

    // Update workspace package.json if needed (register in CLI dependencies)
    const cliPackagePath = join(packagesDir, 'cli', 'package.json')
    if (existsSync(cliPackagePath)) {
      const cliPkg = JSON.parse(await readFile(cliPackagePath, 'utf-8'))
      const modulePkgName = `@buildmate/commands-${moduleName}`

      if (!cliPkg.dependencies[modulePkgName]) {
        cliPkg.dependencies[modulePkgName] = 'workspace:*'
        cliPkg.oclif.plugins.push(modulePkgName)
        if (cliPkg.oclif.topics[topicPrefix] === undefined) {
          cliPkg.oclif.topics[topicPrefix] = { description: `${displayName} commands` }
        }
        await writeFile(cliPackagePath, JSON.stringify(cliPkg, null, 2), 'utf-8')
      }
    }

    spinner.succeed(`Module created at packages/${moduleName}/`)

    this.log('')
    this.log('Next steps:')
    this.log(`  1. cd packages/${moduleName}`)
    this.log('  2. Edit commands in src/commands/')
    this.log('  3. pnpm install')
    this.log('  4. pnpm build')
    this.log(`  5. Test: node packages/cli/bin/run.js ${topicPrefix}:hello`)
  }
}
```

- [ ] **Step 2: 更新 CLI package.json 的 topics**

在 `packages/cli/package.json` 的 `oclif.topics` 中添加：

```json
{
  "dev": { "description": "Development tools" }
}
```

- [ ] **Step 3: 构建验证**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm --filter @buildmate/cli build
```

- [ ] **Step 4: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/cli/src/commands/dev/ packages/cli/package.json
git commit -m "feat(cli): add dev:create-module scaffold command"
```

---

## Task 2: GitHub Actions CI

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: 创建 CI workflow**

```yaml
name: CI

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18, 20, 22]

    steps:
      - uses: actions/checkout@v4

      - name: Install pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 10

      - name: Setup Node.js ${{ matrix.node-version }}
        uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node-version }}
          cache: pnpm

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build
        run: pnpm build

      - name: Type check
        run: pnpm -r exec tsc --noEmit

      - name: Test
        run: pnpm test
```

- [ ] **Step 2: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add .github/workflows/ci.yml
git commit -m "ci: add GitHub Actions CI workflow"
```

---

## Task 3: GitHub Actions Release

**Files:**
- Create: `.github/workflows/release.yml`

- [ ] **Step 1: 创建 Release workflow**

```yaml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  release:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write

    steps:
      - uses: actions/checkout@v4

      - name: Install pnpm
        uses: pnpm/action-setup@v4
        with:
          version: 10

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: pnpm
          registry-url: https://registry.npmjs.org

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Build
        run: pnpm build

      - name: Test
        run: pnpm test

      - name: Publish packages
        run: pnpm -r publish --access public --no-git-checks
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

- [ ] **Step 2: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add .github/workflows/release.yml
git commit -m "ci: add GitHub Actions release workflow"
```

---

## Task 4: 最终全量验证

- [ ] **Step 1: 全量构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm build
```

Expected: 所有包构建成功

- [ ] **Step 2: 全量测试**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm test
```

Expected: 所有测试通过

- [ ] **Step 3: 手动验证 CLI 完整功能**

```bash
# 帮助
node packages/cli/bin/run.js help

# Auth 流程
node packages/cli/bin/run.js auth:token:set gitlab glpat-xxx --description "GitLab Token"
node packages/cli/bin/run.js auth:token:list
node packages/cli/bin/run.js auth:status

# Config 流程
node packages/cli/bin/run.js config:set registry https://npm.example.com
node packages/cli/bin/run.js config:get registry

# 模块列表
node packages/cli/bin/run.js module:list

# 公共命令
node packages/cli/bin/run.js build --help
node packages/cli/bin/run.js deploy --help
node packages/cli/bin/run.js test --help

# 前端命令
node packages/cli/bin/run.js fe:scaffold --help
node packages/cli/bin/run.js fe:lint --help
```

Expected: 所有命令正常响应

- [ ] **Step 4: 提交最终状态**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add -A
git status  # 确认没有遗漏
git commit -m "chore: finalize phase 5 - dev tools and CI/CD"
```

- [ ] **Step 5: Phase 5 完成，项目 MVP 就绪**

所有5个阶段均已完成：
1. Phase 1: Monorepo 基础 + @buildmate/shared
2. Phase 2: @buildmate/cli 核心 + auth + config
3. Phase 3: ScriptRunner + ModuleRegistry + module 命令
4. Phase 4: commands-core + commands-frontend + plugin-template
5. Phase 5: dev:create-module + CI/CD
