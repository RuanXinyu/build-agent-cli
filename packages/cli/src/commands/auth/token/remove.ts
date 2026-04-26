import { Command, Args } from '@oclif/core'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { ConfigManager } from '@buildmate/shared'
import { AuthManager } from '../../../lib/auth.js'

export default class AuthTokenRemove extends Command {
  static description = 'Remove a named token'
  static examples = ['<%= config.bin %> auth:token:remove gitlab']

  static args = {
    name: Args.string({ description: 'Token name to remove', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(AuthTokenRemove)
    const configManager = new ConfigManager(join(homedir(), '.buildagentcli'))
    const authManager = new AuthManager(configManager)

    await authManager.removeToken(args.name)
    this.log(`Token '${args.name}' removed.`)
  }
}
