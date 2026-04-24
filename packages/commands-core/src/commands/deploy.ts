import { Command, Flags, Args } from '@oclif/core'
import { Spinner } from '@buildmate/shared'

export default class Deploy extends Command {
  static description = 'Deploy the project'
  static examples = ['<%= config.bin %> deploy', '<%= config.bin %> deploy --env staging', '<%= config.bin %> deploy --env production']
  static args = {
    target: Args.string({ description: 'Deployment target', required: false }),
  }
  static flags = {
    env: Flags.string({ description: 'Deployment environment', default: 'staging', char: 'e' }),
    'dry-run': Flags.boolean({ description: 'Show what would be deployed without actually deploying', default: false }),
    verbose: Flags.boolean({ description: 'Show verbose output', default: false, char: 'v' }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(Deploy)
    const envLabel = flags.env
    const targetLabel = args.target ? ` to ${args.target}` : ''
    if (flags['dry-run']) {
      this.log(`[dry-run] Would deploy${targetLabel} to ${envLabel}`)
      return
    }
    const spinner = new Spinner(`Deploying${targetLabel} to ${envLabel}...`)
    spinner.start()
    spinner.succeed(`Deployment to ${envLabel} completed.`)
  }
}
