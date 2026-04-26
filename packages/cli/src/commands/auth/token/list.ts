import pc from 'picocolors'
import { BaseCommand } from '@buildmate/shared'

export default class AuthTokenList extends BaseCommand<typeof AuthTokenList> {
  static description = 'List all configured token names'
  static examples = ['<%= config.bin %> auth:token:list']

  public async run(): Promise<void> {
    const names = await this.authManager.listTokenNames()
    if (names.length === 0) {
      this.log('No tokens configured. Run `bac auth:login` to add one.')
      return
    }

    this.log(pc.bold('Configured tokens:'))
    for (const name of names) {
      const entry = await this.authManager.getTokenEntry(name)
      const desc = entry.description ? pc.gray(` — ${entry.description}`) : ''
      this.log(`  ${pc.green(name)}${desc}`)
    }
  }
}
