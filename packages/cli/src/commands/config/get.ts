import { Args } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class ConfigGet extends BaseCommand<typeof ConfigGet> {
  static description = 'Get a configuration value'

  static examples = [
    '<%= config.bin %> config:get registry',
    '<%= config.bin %> config:get cache.ttl',
  ]

  static args = {
    key: Args.string({ description: 'Config key (supports dot notation)', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(ConfigGet)
    const config = await this.configManager.readGlobalConfig()

    const value = args.key.split('.').reduce((obj: any, key: string) => obj?.[key], config)
    if (value === undefined) {
      this.log('(not set)')
    } else {
      this.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2))
    }
  }
}
