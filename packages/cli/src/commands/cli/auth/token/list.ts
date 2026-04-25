import { Command } from '@oclif/core'
import pc from 'picocolors'
import { AuthManager } from '../../../../lib/auth.js'
import { ConfigManager } from '../../../../lib/config.js'

export default class AuthTokenList extends Command {
  static description = 'List all configured token names'
  static examples = ['<%= config.bin %> auth:token:list']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    const names = await authManager.listTokenNames()
    if (names.length === 0) {
      this.log('No tokens configured. Run `bac auth:login` to add one.')
      return
    }

    this.log(pc.bold('Configured tokens:'))
    for (const name of names) {
      const entry = await authManager.getTokenEntry(name)
      const desc = entry.description ? pc.gray(` — ${entry.description}`) : ''
      this.log(`  ${pc.green(name)}${desc}`)
    }
  }
}
