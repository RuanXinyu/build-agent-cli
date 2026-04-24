import { Command, Args } from '@oclif/core'
import { Spinner, ModuleRegistry } from '@buildmate/shared'
import { ConfigManager } from '../../lib/config.js'

export default class ModuleUninstall extends Command {
  static description = 'Uninstall a command module'
  static examples = ['<%= config.bin %> module:uninstall @buildmate/commands-infra']

  static args = {
    name: Args.string({
      description: 'Module name to uninstall',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(ModuleUninstall)
    const configManager = new ConfigManager()
    const registry = new ModuleRegistry(configManager.getConfigDir())

    const module = await registry.getModule(args.name)
    if (!module) {
      this.error(`Module '${args.name}' is not installed.`)
      return
    }

    const spinner = new Spinner(`Uninstalling module ${args.name}...`)
    spinner.start()

    try {
      await this.config.runCommand('plugins:uninstall', [args.name])
      await registry.removeModule(args.name)
      spinner.succeed(`Module '${args.name}' uninstalled.`)
    } catch (err: any) {
      spinner.fail(`Failed to uninstall module '${args.name}'`)
      this.error(err.message)
    }
  }
}
