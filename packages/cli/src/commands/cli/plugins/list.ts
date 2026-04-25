import { Command } from '@oclif/core'

export default class CliPluginsList extends Command {
  static description = 'List installed CLI plugins'
  static examples = ['<%= config.bin %> cli:plugins:list']

  public async run(): Promise<void> {
    await this.config.runCommand('plugins', [])
  }
}
