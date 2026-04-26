import { Command } from '@oclif/core'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { AuthManager, ConfigManager } from '@buildmate/shared'

export default class AuthLogout extends Command {
  static description = 'Clear all stored tokens'
  static examples = ['<%= config.bin %> auth:logout']

  public async run(): Promise<void> {
    const configManager = new ConfigManager(join(homedir(), '.buildagentcli'))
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
