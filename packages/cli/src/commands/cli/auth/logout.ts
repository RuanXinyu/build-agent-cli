import { Command } from '@oclif/core'
import { AuthManager } from '../../../lib/auth.js'
import { ConfigManager } from '../../../lib/config.js'

export default class AuthLogout extends Command {
  static description = 'Clear all stored tokens'
  static examples = ['<%= config.bin %> auth:logout']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    const names = await authManager.listTokenNames()
    if (names.length === 0) {
      this.log('No tokens to remove.')
      return
    }

    for (const name of names) {
      await authManager.removeToken(name)
    }
    this.log('All tokens removed.')
  }
}
