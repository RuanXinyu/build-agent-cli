import { Args, Flags } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class AuthTokenSet extends BaseCommand<typeof AuthTokenSet> {
  static description = 'Set a named token'
  static examples = [
    '<%= config.bin %> auth:token:set gitlab my-gitlab-token',
    '<%= config.bin %> auth:token:set k8s my-k8s-token --description "Kubernetes access"',
  ]

  static args = {
    name: Args.string({ description: 'Token name', required: true }),
    value: Args.string({ description: 'Token value', required: true }),
  }

  static flags = {
    description: Flags.string({ description: 'Token description', char: 'd' }),
  }

  public async run(): Promise<void> {
    const { args, flags } = await this.parse(AuthTokenSet)
    await this.authManager.setToken(args.name, args.value, flags.description)
    this.log(`Token '${args.name}' saved.`)
  }
}
