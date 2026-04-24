import { Command, Args, Flags } from '@oclif/core'
import { Spinner, ModuleRegistry } from '@buildmate/shared'
import { ConfigManager } from '../../lib/config.js'

export default class ModuleInstall extends Command {
  static description = 'Install a command module'
  static examples = [
    '<%= config.bin %> module:install @buildmate/commands-infra',
    '<%= config.bin %> module:install ./packages/commands-infra',
    '<%= config.bin %> module:install ./packages/commands-infra --dev',
  ]

  static args = {
    name: Args.string({
      description: 'Module name (npm package), local path, or git URL',
      required: true,
    }),
  }

  static flags = {
    dev: Flags.boolean({
      description: 'Install in dev mode (loaded from source, no copy)',
      default: false,
      char: 'd',
    }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(ModuleInstall)
    const configManager = new ConfigManager()
    const registry = new ModuleRegistry(configManager.getConfigDir())

    const spinner = new Spinner(`Installing module ${args.name}...`)
    spinner.start()

    try {
      const source = this.resolveSource(args.name)

      if (source === 'local') {
        await this.config.runCommand('plugins:link', [args.name])
      } else {
        await this.config.runCommand('plugins:install', [args.name])
      }

      const moduleVersion = args.name.includes('@') ? args.name.split('@').pop() ?? '0.0.0' : '0.0.0'
      await registry.addModule({
        id: this.normalizeModuleName(args.name),
        version: moduleVersion,
        source,
        installedAt: new Date().toISOString(),
        devMode: flags.dev,
      })

      spinner.succeed(`Module '${args.name}' installed successfully.`)
    } catch (err: any) {
      spinner.fail(`Failed to install module '${args.name}'`)
      this.error(err.message)
    }
  }

  private resolveSource(name: string): 'npm' | 'local' | 'git' {
    if (name.startsWith('./') || name.startsWith('../') || name.startsWith('/')) {
      return 'local'
    }
    if (name.startsWith('git+') || name.startsWith('git://') || name.includes('.git')) {
      return 'git'
    }
    return 'npm'
  }

  private normalizeModuleName(name: string): string {
    // Strip version suffix for registry id
    // e.g., @buildmate/commands-infra@1.2.0 -> @buildmate/commands-infra
    const atIndex = name.lastIndexOf('@')
    if (atIndex > 0) {
      return name.substring(0, atIndex)
    }
    return name
  }
}
