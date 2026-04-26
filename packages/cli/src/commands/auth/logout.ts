import { BaseCommand } from '@buildmate/shared'

export default class AuthLogout extends BaseCommand<typeof AuthLogout> {
  static description = 'Clear all stored tokens'
  static examples = ['<%= config.bin %> auth:logout']

  public async run(): Promise<void> {
    const names = await this.authManager.listTokenNames()
    if (names.length === 0) {
      this.log('No tokens to remove.')
      return
    }

    for (const name of names) {
      await this.authManager.removeToken(name)
    }
    this.log('All tokens removed.')
  }
}
