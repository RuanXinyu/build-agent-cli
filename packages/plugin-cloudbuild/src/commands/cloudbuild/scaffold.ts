import { Args, Flags } from '@oclif/core'
import { BaseCommand, Spinner } from '@buildmate/shared'
import { mkdirSync, writeFileSync } from 'node:fs'

export default class CloudbuildScaffold extends BaseCommand<typeof CloudbuildScaffold> {
  static description = 'Create a new cloud build project scaffold'
  static examples = ['<%= config.bin %> cloudbuild:scaffold my-app', '<%= config.bin %> cloudbuild:scaffold my-app --template react']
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
    const { args, flags } = await this.parse(CloudbuildScaffold)
    const spinner = new Spinner(`Creating ${flags.template} project '${args.name}'...`)
    spinner.start()

    mkdirSync(args.name, { recursive: true })
    writeFileSync(`${args.name}/package.json`, JSON.stringify({ name: args.name, scripts: {} }, null, 2))
    writeFileSync(`${args.name}/README.md`, `# ${args.name} (${flags.template})\n`)

    spinner.succeed(`Project '${args.name}' created with ${flags.template} template.`)
  }
}
