import { Command } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class CliPluginsUpdate extends Command {
  static description = 'Update all installed CLI plugins'
  static examples = ['<%= config.bin %> cli:plugins:update']

  public async run(): Promise<void> {
    const spinner = new Spinner('Updating plugins...')
    spinner.start()

    try {
      await this.config.runCommand('plugins:update', [])
      spinner.succeed('All plugins are up to date.')
    } catch (err: any) {
      spinner.fail('Plugin update failed')
      this.error(err.message)
    }
  }
}
