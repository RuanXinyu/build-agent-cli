import { Command, Args, Flags } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class CliPluginsInstall extends Command {
  static description = 'Install a CLI plugin'
  static examples = [
    '<%= config.bin %> cli:plugins:install @buildmate/commands-infra',
    '<%= config.bin %> cli:plugins:install ./packages/commands-infra',
  ]

  static args = {
    name: Args.string({
      description: 'Plugin name (npm package), local path, or git URL',
      required: true,
    }),
  }

  static flags = {
    dev: Flags.boolean({
      description: 'Link local plugin for development (auto-detected for local paths)',
      default: false,
      char: 'd',
    }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(CliPluginsInstall)
    const isLocal = args.name.startsWith('./') || args.name.startsWith('../') || args.name.startsWith('/')
    const spinner = new Spinner(`Installing ${args.name}...`)
    spinner.start()

    try {
      if (isLocal || flags.dev) {
        await this.config.runCommand('plugins:link', [args.name])
      } else {
        await this.config.runCommand('plugins:install', [args.name])
      }
      spinner.succeed(`Plugin '${args.name}' installed.`)
    } catch (err: any) {
      spinner.fail(`Failed to install '${args.name}'`)
      this.error(err.message)
    }
  }
}
