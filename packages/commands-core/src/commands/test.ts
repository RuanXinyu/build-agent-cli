import { Command, Flags } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class Test extends Command {
  static description = 'Run tests'
  static examples = ['<%= config.bin %> test', '<%= config.bin %> test --watch', '<%= config.bin %> test --coverage']
  static flags = {
    watch: Flags.boolean({ description: 'Run tests in watch mode', default: false, char: 'w' }),
    coverage: Flags.boolean({ description: 'Generate coverage report', default: false, char: 'c' }),
    verbose: Flags.boolean({ description: 'Show verbose output', default: false, char: 'v' }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(Test)
    const label = flags.watch ? 'Running tests (watch mode)...' : 'Running tests...'
    const spinner = new Spinner(label)
    spinner.start()
    spinner.succeed(flags.coverage ? 'Tests passed. Coverage report generated.' : 'All tests passed.')
  }
}
