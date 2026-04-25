import { Command, Args } from '@oclif/core'
import { AuthManager } from '../../../../lib/auth.js'
import { ConfigManager } from '../../../../lib/config.js'

export default class AuthTokenRemove extends Command {
  static description = 'Remove a named token'
  static examples = ['<%= config.bin %> auth:token:remove gitlab']

  static args = {
    name: Args.string({ description: 'Token name to remove', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(AuthTokenRemove)
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    await authManager.removeToken(args.name)
    this.log(`Token '${args.name}' removed.`)
  }
}
