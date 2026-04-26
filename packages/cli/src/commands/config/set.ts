import { Args } from '@oclif/core'
import { BaseCommand } from '@buildmate/shared'

export default class ConfigSet extends BaseCommand<typeof ConfigSet> {
  static description = 'Set a configuration value'

  static examples = [
    '<%= config.bin %> config:set registry https://npm.example.com',
    '<%= config.bin %> config:set cache.ttl 3600',
  ]

  static args = {
    key: Args.string({ description: 'Config key (supports dot notation)', required: true }),
    value: Args.string({ description: 'Config value', required: true }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(ConfigSet)
    const config = await this.configManager.readGlobalConfig()

    const keys = args.key.split('.')
    let target: any = config
    for (let i = 0; i < keys.length - 1; i++) {
      if (target[keys[i]] === undefined) {
        target[keys[i]] = {}
      }
      target = target[keys[i]]
    }

    // Try to parse as number or boolean
    let value: any = args.value
    if (value === 'true') value = true
    else if (value === 'false') value = false
    else if (!isNaN(Number(value)) && value !== '') value = Number(value)

    target[keys[keys.length - 1]] = value
    await this.configManager.writeGlobalConfig(config)
    this.log(`Set ${args.key} = ${JSON.stringify(value)}`)
  }
}
