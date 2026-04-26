import { Command } from '@oclif/core'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { ConfigManager } from '@buildmate/shared'
import { AuthManager } from '../../lib/auth.js'

export default class AuthStatus extends Command {
  static description = 'Show current authentication status'
  static examples = ['<%= config.bin %> auth:status']

  public async run(): Promise<void> {
    const configManager = new ConfigManager(join(homedir(), '.buildagentcli'))
    const authManager = new AuthManager(configManager)

    const names = await authManager.listTokenNames()
    if (names.length === 0) {
      this.log('Not authenticated. Run `bac auth:login` to get started.')
      return
    }

    this.log('Authenticated with the following tokens:')
    for (const name of names) {
      const entry = await authManager.getTokenEntry(name)
      this.log(`  ${name}: ${entry.description ?? 'no description'}`)
    }
  }
}
