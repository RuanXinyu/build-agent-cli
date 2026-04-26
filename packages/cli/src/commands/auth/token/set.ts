import { Command, Args, Flags } from '@oclif/core'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { ConfigManager } from '@buildmate/shared'
import { AuthManager } from '../../../lib/auth.js'

export default class AuthTokenSet extends Command {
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
    const configManager = new ConfigManager(join(homedir(), '.buildagentcli'))
    const authManager = new AuthManager(configManager)

    await authManager.setToken(args.name, args.value, flags.description)
    this.log(`Token '${args.name}' saved.`)
  }
}
