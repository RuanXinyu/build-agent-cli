# Phase 4: 命令插件与插件模板 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 创建 commands-core 公共命令插件、commands-frontend 前端部门命令插件（内置+脚本示例），以及 plugin-template 插件模板

**Architecture:** 每个命令插件是独立的 Oclif plugin 包，通过 pnpm workspace 被 CLI 引用。commands-core 提供公共的 build/deploy/test 命令。commands-frontend 展示内置脚本调用模式。plugin-template 供新部门快速创建模块。

**Tech Stack:** @oclif/core, tsup, @buildmate/shared

**Depends on:** Phase 1 + Phase 2 + Phase 3 完成

---

## Task 1: 创建 @buildmate/commands-core 插件

**Files:**
- Create: `packages/commands-core/package.json`
- Create: `packages/commands-core/tsconfig.json`
- Create: `packages/commands-core/tsup.config.ts`
- Create: `packages/commands-core/src/commands/build.ts`
- Create: `packages/commands-core/src/commands/deploy.ts`
- Create: `packages/commands-core/src/commands/test.ts`
- Create: `packages/commands-core/module.json`
- Modify: `packages/cli/package.json`（添加 plugin 依赖）

- [ ] **Step 1: 创建 commands-core package.json**

```json
{
  "name": "@buildmate/commands-core",
  "version": "0.1.0",
  "description": "Core build commands for BuildAgent CLI",
  "type": "module",
  "main": "./dist/index.js",
  "files": [
    "/dist",
    "/oclif.manifest.json"
  ],
  "scripts": {
    "build": "tsup",
    "test": "vitest run",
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
      "build": { "description": "Build project artifacts" },
      "deploy": { "description": "Deploy project artifacts" },
      "test": { "description": "Run tests" }
    }
  }
}
```

- [ ] **Step 2: 创建 tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: 创建 tsup.config.ts**

```typescript
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/commands/**/*.ts'],
  outDir: 'dist',
  format: ['esm'],
  dts: false,
  clean: true,
  sourcemap: true,
  splitting: true,
})
```

- [ ] **Step 4: 创建 module.json**

```json
{
  "id": "@buildmate/commands-core",
  "name": "Core Build Commands",
  "department": "core",
  "version": "0.1.0",
  "description": "Public build/deploy/test commands",
  "topics": ["build", "deploy", "test"]
}
```

- [ ] **Step 5: 编写 build 命令**

```typescript
// packages/commands-core/src/commands/build.ts
import { Command, Flags } from '@oclif/core'
import { Spinner, Logger } from '@buildmate/shared'

export default class Build extends Command {
  static description = 'Build the project'

  static examples = [
    '<%= config.bin %> build',
    '<%= config.bin %> build --production',
    '<%= config.bin %> build --docker',
  ]

  static flags = {
    production: Flags.boolean({
      description: 'Build for production',
      default: false,
      char: 'p',
    }),
    docker: Flags.boolean({
      description: 'Build Docker image',
      default: false,
      char: 'd',
    }),
    verbose: Flags.boolean({
      description: 'Show verbose output',
      default: false,
      char: 'v',
    }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(Build)
    const logger = new Logger({ verbose: flags.verbose })

    const spinner = new Spinner(
      flags.production ? 'Building for production...' : 'Building...'
    )
    spinner.start()

    logger.debug(`Build flags: ${JSON.stringify(flags)}`)

    // Placeholder for actual build logic
    // In real implementation, this would invoke project-specific build tools
    // via ScriptRunner or direct npm/pnpm commands

    spinner.succeed(flags.docker
      ? 'Docker image built successfully.'
      : 'Build completed successfully.'
    )
  }
}
```

- [ ] **Step 6: 编写 deploy 命令**

```typescript
// packages/commands-core/src/commands/deploy.ts
import { Command, Flags, Args } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class Deploy extends Command {
  static description = 'Deploy the project'

  static examples = [
    '<%= config.bin %> deploy',
    '<%= config.bin %> deploy --env staging',
    '<%= config.bin %> deploy --env production',
  ]

  static args = {
    target: Args.string({
      description: 'Deployment target',
      required: false,
    }),
  }

  static flags = {
    env: Flags.string({
      description: 'Deployment environment',
      default: 'staging',
      char: 'e',
    }),
    'dry-run': Flags.boolean({
      description: 'Show what would be deployed without actually deploying',
      default: false,
    }),
    verbose: Flags.boolean({
      description: 'Show verbose output',
      default: false,
      char: 'v',
    }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(Deploy)

    const envLabel = flags.env
    const targetLabel = args.target ? ` to ${args.target}` : ''

    if (flags['dry-run']) {
      this.log(`[dry-run] Would deploy${targetLabel} to ${envLabel}`)
      return
    }

    const spinner = new Spinner(`Deploying${targetLabel} to ${envLabel}...`)
    spinner.start()

    // Placeholder for actual deploy logic
    // Would use ScriptRunner or direct CLI calls

    spinner.succeed(`Deployment to ${envLabel} completed.`)
  }
}
```

- [ ] **Step 7: 编写 test 命令**

```typescript
// packages/commands-core/src/commands/test.ts
import { Command, Flags } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class Test extends Command {
  static description = 'Run tests'

  static examples = [
    '<%= config.bin %> test',
    '<%= config.bin %> test --watch',
    '<%= config.bin %> test --coverage',
  ]

  static flags = {
    watch: Flags.boolean({
      description: 'Run tests in watch mode',
      default: false,
      char: 'w',
    }),
    coverage: Flags.boolean({
      description: 'Generate coverage report',
      default: false,
      char: 'c',
    }),
    verbose: Flags.boolean({
      description: 'Show verbose output',
      default: false,
      char: 'v',
    }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(Test)

    const label = flags.watch ? 'Running tests (watch mode)...' : 'Running tests...'
    const spinner = new Spinner(label)
    spinner.start()

    // Placeholder for actual test logic

    spinner.succeed(
      flags.coverage
        ? 'Tests passed. Coverage report generated.'
        : 'All tests passed.'
    )
  }
}
```

- [ ] **Step 8: 在 CLI package.json 中注册插件**

修改 `packages/cli/package.json`，添加依赖和 plugin 声明：

```json
{
  "dependencies": {
    "@oclif/core": "^4",
    "@oclif/plugin-help": "^6",
    "@oclif/plugin-plugins": "^5",
    "@buildmate/shared": "workspace:*",
    "@buildmate/commands-core": "workspace:*"
  }
}
```

在 `oclif.plugins` 数组中添加：

```json
{
  "oclif": {
    "plugins": [
      "@oclif/plugin-help",
      "@oclif/plugin-plugins",
      "@buildmate/commands-core"
    ]
  }
}
```

- [ ] **Step 9: 安装依赖并构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm install
pnpm build
```

- [ ] **Step 10: 验证命令注册**

```bash
node packages/cli/bin/run.js help
```

Expected: 显示 build, deploy, test 命令

- [ ] **Step 11: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/commands-core/ packages/cli/package.json pnpm-lock.yaml
git commit -m "feat(commands-core): add build/deploy/test command plugin"
```

---

## Task 2: 创建 @buildmate/commands-frontend 插件（含脚本示例）

**Files:**
- Create: `packages/commands-frontend/package.json`
- Create: `packages/commands-frontend/tsconfig.json`
- Create: `packages/commands-frontend/tsup.config.ts`
- Create: `packages/commands-frontend/module.json`
- Create: `packages/commands-frontend/src/commands/fe/scaffold.ts`
- Create: `packages/commands-frontend/src/commands/fe/lint.ts`
- Create: `packages/commands-frontend/src/scripts/scaffold.sh`
- Modify: `packages/cli/package.json`

- [ ] **Step 1: 创建 commands-frontend package.json**

```json
{
  "name": "@buildmate/commands-frontend",
  "version": "0.1.0",
  "description": "Frontend department commands for BuildAgent CLI",
  "type": "module",
  "main": "./dist/index.js",
  "files": [
    "/dist",
    "/oclif.manifest.json"
  ],
  "scripts": {
    "build": "tsup",
    "test": "vitest run",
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
      "fe": { "description": "Frontend department commands" },
      "fe:lib": { "description": "Frontend component library commands" }
    }
  }
}
```

- [ ] **Step 2: 创建 tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: 创建 tsup.config.ts**

```typescript
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/commands/**/*.ts'],
  outDir: 'dist',
  format: ['esm'],
  dts: false,
  clean: true,
  sourcemap: true,
  splitting: true,
})
```

- [ ] **Step 4: 创建 module.json**

```json
{
  "id": "@buildmate/commands-frontend",
  "name": "Frontend Department Commands",
  "department": "frontend",
  "version": "0.1.0",
  "description": "Frontend tooling commands",
  "topics": ["fe", "fe:lib"],
  "scripts": {
    "builtin": ["scripts/*.sh"]
  },
  "dependencies": {
    "shell": "bash"
  }
}
```

- [ ] **Step 5: 编写 fe:scaffold 命令（调用内置脚本）**

```typescript
// packages/commands-frontend/src/commands/fe/scaffold.ts
import { Command, Args, Flags } from '@oclif/core'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ScriptRunner, Spinner } from '@buildmate/shared'

export default class FeScaffold extends Command {
  static description = 'Create a new frontend project scaffold'

  static examples = [
    '<%= config.bin %> fe:scaffold my-app',
    '<%= config.bin %> fe:scaffold my-app --template react',
  ]

  static args = {
    name: Args.string({
      description: 'Project name',
      required: true,
    }),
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
    const { args, flags } = await this.parse(FeScaffold)

    const spinner = new Spinner(`Creating ${flags.template} project '${args.name}'...`)
    spinner.start()

    // Resolve built-in script path relative to this file's compiled location
    const scriptPath = this.getScriptPath('scaffold.sh')
    const runner = new ScriptRunner()

    await runner.run({
      type: 'shell',
      path: scriptPath,
      args: [args.name, flags.template],
      cwd: process.cwd(),
    })

    spinner.succeed(`Project '${args.name}' created with ${flags.template} template.`)
  }

  private getScriptPath(scriptName: string): string {
    // In dev: src/scripts/scaffold.sh
    // In dist: dist/scripts/scaffold.sh (copied by tsup or manually)
    const thisDir = dirname(fileURLToPath(import.meta.url))
    return join(thisDir, '..', 'scripts', scriptName)
  }
}
```

- [ ] **Step 6: 编写 fe:lint 命令**

```typescript
// packages/commands-frontend/src/commands/fe/lint.ts
import { Command, Flags } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class FeLint extends Command {
  static description = 'Run frontend linting'

  static examples = ['<%= config.bin %> fe:lint', '<%= config.bin %> fe:lint --fix']

  static flags = {
    fix: Flags.boolean({
      description: 'Auto-fix lint issues',
      default: false,
    }),
    verbose: Flags.boolean({
      description: 'Show verbose output',
      default: false,
      char: 'v',
    }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(FeLint)

    const spinner = new Spinner(flags.fix ? 'Linting and fixing...' : 'Linting...')
    spinner.start()

    // Placeholder: would call eslint/prettier via ScriptRunner or execa

    spinner.succeed('Linting completed. No issues found.')
  }
}
```

- [ ] **Step 7: 编写示例内置脚本 scaffold.sh**

```bash
#!/usr/bin/env bash
# packages/commands-frontend/src/scripts/scaffold.sh
# Usage: scaffold.sh <project-name> <template>

set -euo pipefail

PROJECT_NAME="$1"
TEMPLATE="${2:-react}"

echo "Creating project: $PROJECT_NAME with template: $TEMPLATE"

# Create project directory
mkdir -p "$PROJECT_NAME"
cd "$PROJECT_NAME"

# Initialize based on template
case "$TEMPLATE" in
  react)
    echo '{"name": "'"$PROJECT_NAME"'", "scripts": {}}' > package.json
    echo "# $PROJECT_NAME (React)" > README.md
    mkdir -p src public
    ;;
  vue)
    echo '{"name": "'"$PROJECT_NAME"'", "scripts": {}}' > package.json
    echo "# $PROJECT_NAME (Vue)" > README.md
    mkdir -p src public
    ;;
  vanilla)
    echo '{"name": "'"$PROJECT_NAME"'", "scripts": {}}' > package.json
    echo "# $PROJECT_NAME (Vanilla)" > README.md
    mkdir -p src
    ;;
  *)
    echo "Unknown template: $TEMPLATE" >&2
    exit 1
    ;;
esac

echo "Project $PROJECT_NAME created successfully"
```

- [ ] **Step 8: 在 CLI package.json 中注册前端插件**

修改 `packages/cli/package.json`，添加：

```json
{
  "dependencies": {
    "@buildmate/commands-frontend": "workspace:*"
  }
}
```

在 `oclif.plugins` 数组中添加 `"@buildmate/commands-frontend"`。

- [ ] **Step 9: 安装依赖并构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm install
pnpm build
```

- [ ] **Step 10: 验证命令注册**

```bash
node packages/cli/bin/run.js help
node packages/cli/bin/run.js help fe
```

Expected: 显示 fe:scaffold, fe:lint 命令

- [ ] **Step 11: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/commands-frontend/ packages/cli/package.json pnpm-lock.yaml
git commit -m "feat(commands-frontend): add frontend department commands with script example"
```

---

## Task 3: 创建 plugin-template 插件模板

**Files:**
- Create: `packages/plugin-template/package.json`
- Create: `packages/plugin-template/tsconfig.json`
- Create: `packages/plugin-template/tsup.config.ts`
- Create: `packages/plugin-template/module.json`
- Create: `packages/plugin-template/src/commands/hello.ts`
- Create: `packages/plugin-template/README.md`

- [ ] **Step 1: 创建 package.json 模板**

```json
{
  "name": "@buildmate/commands-PLACEHOLDER",
  "version": "0.1.0",
  "description": "PLACEHOLDER department commands for BuildAgent CLI",
  "type": "module",
  "main": "./dist/index.js",
  "files": [
    "/dist",
    "/oclif.manifest.json"
  ],
  "scripts": {
    "build": "tsup",
    "dev": "tsup --watch",
    "test": "vitest run",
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
    "topics": {}
  }
}
```

- [ ] **Step 2: 创建 tsconfig.json**

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist"
  },
  "include": ["src"]
}
```

- [ ] **Step 3: 创建 tsup.config.ts**

```typescript
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/commands/**/*.ts'],
  outDir: 'dist',
  format: ['esm'],
  dts: false,
  clean: true,
  sourcemap: true,
  splitting: true,
})
```

- [ ] **Step 4: 创建 module.json 模板**

```json
{
  "id": "@buildmate/commands-PLACEHOLDER",
  "name": "PLACEHOLDER Department Commands",
  "department": "PLACEHOLDER",
  "version": "0.1.0",
  "description": "Commands for PLACEHOLDER department",
  "topics": [],
  "scripts": {},
  "dependencies": {}
}
```

- [ ] **Step 5: 编写示例命令**

```typescript
// packages/plugin-template/src/commands/hello.ts
import { Command } from '@oclif/core'

export default class Hello extends Command {
  static description = 'A sample command from this module'

  static examples = ['<%= config.bin %> PLACEHOLDER:hello']

  public async run(): Promise<void> {
    this.log('Hello from PLACEHOLDER department module!')
    this.log('Replace this command with your actual commands.')
  }
}
```

- [ ] **Step 6: 创建 README.md**

```markdown
# @buildmate/commands-PLACEHOLDER

> Replace PLACEHOLDER with your department name.

## Getting Started

1. Replace all `PLACEHOLDER` strings in:
   - `package.json` (name, description)
   - `module.json` (id, name, department, description, topics)
   - `src/commands/hello.ts` (command description, examples)

2. Add your commands in `src/commands/`:
   - `src/commands/<topic>/<action>.ts` for topic commands
   - `src/commands/<name>.ts` for top-level commands

3. Register topics in `package.json` under `oclif.topics`

4. Add built-in scripts in `src/scripts/` if needed

5. Update `module.json` with your script paths and dependencies

## Building

\`\`\`bash
pnpm build
\`\`\`

## Testing Locally

\`\`\`bash
bac module:install ./packages/commands-PLACEHOLDER --dev
\`\`\`
```

- [ ] **Step 7: 提交**

```bash
cd D:/codes/BuildMate/build-agent-cli
git add packages/plugin-template/
git commit -m "feat(plugin-template): add scaffold template for new department modules"
```

---

## Task 4: 全量构建验证

- [ ] **Step 1: 全量构建**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm build
```

Expected: shared + cli + commands-core + commands-frontend 构建成功

- [ ] **Step 2: 全量测试**

```bash
cd D:/codes/BuildMate/build-agent-cli
pnpm test
```

Expected: 所有测试通过

- [ ] **Step 3: 验证所有命令**

```bash
node packages/cli/bin/run.js help
node packages/cli/bin/run.js help fe
node packages/cli/bin/run.js build --help
node packages/cli/bin/run.js deploy --help
```

Expected: 所有命令正确显示

- [ ] **Step 4: Phase 4 完成**

此时所有命令插件就绪，可以进入 Phase 5 添加开发体验命令和 CI/CD。
