import { Command, Args } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class CliPluginsLink extends Command {
  static description = 'Link a local plugin for development'
  static examples = [
    '<%= config.bin %> cli:plugins:link ./packages/commands-infra',
  ]

  static args = {
    path: Args.string({
      description: 'Local path to the plugin',
      required: true,
    }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(CliPluginsLink)
    const spinner = new Spinner(`Linking ${args.path}...`)
    spinner.start()

    try {
      await this.config.runCommand('plugins:link', [args.path])
      spinner.succeed(`Plugin linked from ${args.path}.`)
    } catch (err: any) {
      spinner.fail(`Failed to link '${args.path}'`)
      this.error(err.message)
    }
  }
}
