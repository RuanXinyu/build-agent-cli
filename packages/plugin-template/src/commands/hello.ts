import { Command } from '@oclif/core'

export default class Hello extends Command {
  static description = 'A sample command from this module'
  static examples = ['<%= config.bin %> PLACEHOLDER:hello']

  public async run(): Promise<void> {
    this.log('Hello from PLACEHOLDER department module!')
    this.log('Replace this command with your actual commands.')
  }
}
