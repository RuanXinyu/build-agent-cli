import { Command } from '@oclif/core'
import { Prompt } from '@buildmate/shared'
import { AuthManager } from '../../../lib/auth.js'
import { ConfigManager } from '../../../lib/config.js'

export default class AuthLogin extends Command {
  static description = 'Login by configuring your access token'
  static examples = ['<%= config.bin %> auth:login']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const authManager = new AuthManager(configManager)

    const token = await Prompt.password({ message: 'Enter your access token:' })
    const description = await Prompt.input({ message: 'Description (optional):', default: 'Default token' })

    await authManager.setToken('default', token, description)
    this.log('Token saved successfully.')
  }
}
