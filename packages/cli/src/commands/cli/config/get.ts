import { Command, Args } from '@oclif/core'
import { ConfigManager } from '../../../lib/config.js'

export default class ConfigGet extends Command {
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
    const configManager = new ConfigManager()
    const config = await configManager.readGlobalConfig()

    const value = args.key.split('.').reduce((obj: any, key: string) => obj?.[key], config)
    if (value === undefined) {
      this.log('(not set)')
    } else {
      this.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2))
    }
  }
}
