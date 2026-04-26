import { BaseCommand } from '@buildmate/shared'

export default class AuthStatus extends BaseCommand<typeof AuthStatus> {
  static description = 'Show current authentication status'
  static examples = ['<%= config.bin %> auth:status']

  public async run(): Promise<void> {
    const names = await this.authManager.listTokenNames()
    if (names.length === 0) {
      this.log('Not authenticated. Run `bac auth:login` to get started.')
      return
    }

    this.log('Authenticated with the following tokens:')
    for (const name of names) {
      const entry = await this.authManager.getTokenEntry(name)
      this.log(`  ${name}: ${entry.description ?? 'no description'}`)
    }
  }
}
