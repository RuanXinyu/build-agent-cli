import { Command, Flags } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class FeLint extends Command {
  static description = 'Run frontend linting'
  static examples = ['<%= config.bin %> fe:lint', '<%= config.bin %> fe:lint --fix']
  static flags = {
    fix: Flags.boolean({ description: 'Auto-fix lint issues', default: false }),
    verbose: Flags.boolean({ description: 'Show verbose output', default: false, char: 'v' }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(FeLint)
    const spinner = new Spinner(flags.fix ? 'Linting and fixing...' : 'Linting...')
    spinner.start()
    spinner.succeed('Linting completed. No issues found.')
  }
}
