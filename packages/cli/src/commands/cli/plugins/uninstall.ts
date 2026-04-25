import { Command, Args } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class CliPluginsUninstall extends Command {
  static description = 'Uninstall a CLI plugin'
  static examples = [
    '<%= config.bin %> cli:plugins:uninstall @buildmate/commands-infra',
  ]

  static args = {
    name: Args.string({
      description: 'Plugin name to uninstall',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(CliPluginsUninstall)
    const spinner = new Spinner(`Uninstalling ${args.name}...`)
    spinner.start()

    try {
      await this.config.runCommand('plugins:uninstall', [args.name])
      spinner.succeed(`Plugin '${args.name}' uninstalled.`)
    } catch (err: any) {
      spinner.fail(`Failed to uninstall '${args.name}'`)
      this.error(err.message)
    }
  }
}
