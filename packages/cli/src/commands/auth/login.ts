import { BaseCommand, Prompt } from '@buildmate/shared'

export default class AuthLogin extends BaseCommand<typeof AuthLogin> {
  static description = 'Login by configuring your access token'
  static examples = ['<%= config.bin %> auth:login']

  public async run(): Promise<void> {
    const token = await Prompt.password({ message: 'Enter your access token:' })
    const description = await Prompt.input({ message: 'Description (optional):', default: 'Default token' })

    await this.authManager.setToken('default', token, description)
    this.log('Token saved successfully.')
  }
}
