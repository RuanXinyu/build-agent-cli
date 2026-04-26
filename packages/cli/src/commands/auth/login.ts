import { Command } from '@oclif/core'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { Prompt, ConfigManager } from '@buildmate/shared'
import { AuthManager } from '../../lib/auth.js'

export default class AuthLogin extends Command {
  static description = 'Login by configuring your access token'
  static examples = ['<%= config.bin %> auth:login']

  public async run(): Promise<void> {
    const configManager = new ConfigManager(join(homedir(), '.buildagentcli'))
    const authManager = new AuthManager(configManager)

    const token = await Prompt.password({ message: 'Enter your access token:' })
    const description = await Prompt.input({ message: 'Description (optional):', default: 'Default token' })

    await authManager.setToken('default', token, description)
    this.log('Token saved successfully.')
  }
}
