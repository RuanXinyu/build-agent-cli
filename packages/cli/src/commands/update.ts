import { Command } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class Update extends Command {
  static description = 'Update the CLI and all installed modules'
  static examples = ['<%= config.bin %> update']

  public async run(): Promise<void> {
    const spinner = new Spinner('Checking for updates...')
    spinner.start()

    try {
      await this.config.runCommand('plugins:update', [])
      spinner.succeed('All modules are up to date.')
    } catch (err: any) {
      spinner.fail('Update failed')
      this.error(err.message)
    }
  }
}
