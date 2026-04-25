import { Command } from '@oclif/core'
import { join, resolve } from 'node:path'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync, mkdirSync } from 'node:fs'
import { Prompt, Spinner } from '@buildmate/shared'

export default class DevCreateModule extends Command {
  static description = 'Scaffold a new command module from template'
  static examples = ['<%= config.bin %> dev:create-module']

  public async run(): Promise<void> {
    this.log('This wizard will help you create a new command module.\n')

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

    const replacements: Record<string, string> = {
      'PLACEHOLDER': department,
      'commands-PLACEHOLDER': `commands-${moduleName}`,
      '@buildmate/commands-PLACEHOLDER': `@buildmate/commands-${moduleName}`,
    }

    await mkdir(targetDir, { recursive: true })
    await mkdir(join(targetDir, 'src'), { recursive: true })
    await mkdir(join(targetDir, 'src', 'commands'), { recursive: true })

    // Process template files
    const templateFiles = [
      { src: 'package.json', dest: 'package.json' },
      { src: 'tsconfig.json', dest: 'tsconfig.json' },
      { src: 'tsup.config.ts', dest: 'tsup.config.ts' },
    ]

    for (const file of templateFiles) {
      const srcPath = join(templateDir, file.src)
      const destPath = join(targetDir, file.dest)

      if (!existsSync(srcPath)) continue

      let content = await readFile(srcPath, 'utf-8')
      for (const [placeholder, replacement] of Object.entries(replacements)) {
        content = content.replaceAll(placeholder, replacement)
      }

      await writeFile(destPath, content, 'utf-8')
    }

    // Generate hello command in topic directory
    const helloSrcPath = join(templateDir, 'src', 'commands', 'hello.ts')
    if (existsSync(helloSrcPath)) {
      const topicCmdDir = join(targetDir, 'src', 'commands', topicPrefix)
      mkdirSync(topicCmdDir, { recursive: true })
      let helloContent = await readFile(helloSrcPath, 'utf-8')
      for (const [placeholder, replacement] of Object.entries(replacements)) {
        helloContent = helloContent.replaceAll(placeholder, replacement)
      }
      await writeFile(join(topicCmdDir, 'hello.ts'), helloContent, 'utf-8')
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

    // Create scripts directory if needed
    if (hasScripts) {
      await mkdir(join(targetDir, 'src', 'scripts'), { recursive: true })
    }

    // Update CLI package.json to register the new module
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
