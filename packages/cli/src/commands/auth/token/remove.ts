import { Args } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class AuthTokenRemove extends BaseCommand<typeof AuthTokenRemove> {
  static description = 'Remove a named token'
  static examples = ['<%= config.bin %> auth:token:remove gitlab']

  static args = {
    name: Args.string({ description: 'Token name to remove', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(AuthTokenRemove)
    await this.authManager.removeToken(args.name)
    this.log(`Token '${args.name}' removed.`)
  }
}
