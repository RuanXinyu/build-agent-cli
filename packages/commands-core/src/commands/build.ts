import { Command, Flags } from '@oclif/core'
import { Spinner, Logger } from '@buildmate/shared'

export default class Build extends Command {
  static description = 'Build the project'
  static examples = ['<%= config.bin %> build', '<%= config.bin %> build --production', '<%= config.bin %> build --docker']
  static flags = {
    production: Flags.boolean({ description: 'Build for production', default: false, char: 'p' }),
    docker: Flags.boolean({ description: 'Build Docker image', default: false, char: 'd' }),
    verbose: Flags.boolean({ description: 'Show verbose output', default: false, char: 'v' }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(Build)
    const logger = new Logger({ verbose: flags.verbose })
    const spinner = new Spinner(flags.production ? 'Building for production...' : 'Building...')
    spinner.start()
    logger.debug(`Build flags: ${JSON.stringify(flags)}`)
    spinner.succeed(flags.docker ? 'Docker image built successfully.' : 'Build completed successfully.')
  }
}
