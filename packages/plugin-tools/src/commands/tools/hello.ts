import { BaseCommand } from '@buildmate/shared'

export default class Hello extends BaseCommand<typeof Hello> {
  static description = 'A sample command from this module'
  static examples = ['<%= config.bin %> tools:hello']

  public async run(): Promise<void> {
    this.log('Hello from tools department module!')
    this.log('Replace this command with your actual commands.')
  }
}
