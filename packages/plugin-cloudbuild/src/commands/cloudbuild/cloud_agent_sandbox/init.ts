import { Flags } from '@oclif/core'
import { BaseCommand, ScriptRunner, Spinner } from '@buildmate/shared'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export default class CloudAgentSandboxInit extends BaseCommand<typeof CloudAgentSandboxInit> {
  static description = 'Initialize a Cloud Agent Sandbox environment'
  static examples = [
    '<%= config.bin %> cloudbuild:cloud_agent_sandbox:init',
    '<%= config.bin %> cloudbuild:cloud_agent_sandbox:init --skip-check',
    '<%= config.bin %> cloudbuild:cloud_agent_sandbox:init --only mcp,skills',
  ]

  static flags = {
    ...BaseCommand.baseFlags,
    'skip-check': Flags.boolean({
      description: 'Skip environment validation',
      default: false,
    }),
    only: Flags.string({
      description: 'Only run specified components (comma-separated: mcp,skills,plugins)',
    }),
  }

  public async run(): Promise<void> {
    const { flags } = await this.parse(CloudAgentSandboxInit)

    const scriptPath = getInitScriptPath()
    const args: string[] = []
    if (flags['skip-check']) args.push('--skip-check')
    if (flags.only) args.push('--only', flags.only)

    const spinner = new Spinner('Initializing Cloud Agent Sandbox...')
    spinner.start()

    try {
      const runner = new ScriptRunner()
      const result = await runner.run({
        type: 'shell',
        path: scriptPath,
        args,
        timeout: 600_000,
      })

      if (flags.verbose) {
        this.log(result.stdout)
      }

      spinner.succeed('Cloud Agent Sandbox initialized successfully.')
    } catch (err: any) {
      spinner.fail('Failed to initialize Cloud Agent Sandbox.')
      this.error(err.message)
    }
  }
}

function getInitScriptPath(): string {
  const thisDir = dirname(fileURLToPath(import.meta.url))
  const pkgRoot = join(thisDir, '..', '..', '..', '..')
  return join(pkgRoot, 'src', 'scripts', 'cloud_agent_sandbox', 'init.sh')
}
