import { Command, Args, Flags } from '@oclif/core'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { ScriptRunner, Spinner } from '@buildmate/shared'

export default class FeScaffold extends Command {
  static description = 'Create a new frontend project scaffold'
  static examples = ['<%= config.bin %> fe:scaffold my-app', '<%= config.bin %> fe:scaffold my-app --template react']
  static args = {
    name: Args.string({ description: 'Project name', required: true }),
  }
  static flags = {
    template: Flags.string({
      description: 'Project template',
      default: 'react',
      options: ['react', 'vue', 'vanilla'],
      char: 't',
    }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(FeScaffold)
    const spinner = new Spinner(`Creating ${flags.template} project '${args.name}'...`)
    spinner.start()

    const scriptPath = this.getScriptPath('scaffold.sh')
    const runner = new ScriptRunner()

    if (!existsSync(scriptPath)) {
      spinner.warn(`Script not found at ${scriptPath}, creating project directly.`)
      const { mkdirSync, writeFileSync } = await import('node:fs')
      mkdirSync(args.name, { recursive: true })
      writeFileSync(`${args.name}/package.json`, JSON.stringify({ name: args.name, scripts: {} }, null, 2))
      writeFileSync(`${args.name}/README.md`, `# ${args.name} (${flags.template})\n`)
      spinner.succeed(`Project '${args.name}' created with ${flags.template} template.`)
      return
    }

    await runner.run({
      type: 'shell',
      path: scriptPath,
      args: [args.name, flags.template],
      cwd: process.cwd(),
    })

    spinner.succeed(`Project '${args.name}' created with ${flags.template} template.`)
  }

  private getScriptPath(scriptName: string): string {
    const thisDir = dirname(fileURLToPath(import.meta.url))
    return join(thisDir, '..', '..', 'scripts', scriptName)
  }
}
