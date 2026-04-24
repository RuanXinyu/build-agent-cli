import { Command } from '@oclif/core'
import pc from 'picocolors'
import { ModuleRegistry } from '@buildmate/shared'
import { ConfigManager } from '../../lib/config.js'

export default class ModuleList extends Command {
  static description = 'List installed command modules'
  static examples = ['<%= config.bin %> module:list']

  public async run(): Promise<void> {
    const configManager = new ConfigManager()
    const registry = new ModuleRegistry(configManager.getConfigDir())
    const modules = await registry.listModules()

    if (modules.length === 0) {
      this.log('No modules installed.')
      this.log('Run `bac module:install <name>` to install a module.')
      return
    }

    this.log(pc.bold('Installed modules:'))
    this.log('')

    const maxIdLen = Math.max(...modules.map(m => m.id.length))
    for (const mod of modules) {
      const sourceLabel = mod.source === 'builtin'
        ? pc.cyan('(builtin)')
        : pc.yellow(`(${mod.source})`)
      const devLabel = mod.devMode ? pc.red(' [dev]') : ''
      this.log(
        `  ${pc.green(mod.id.padEnd(maxIdLen))}  ${pc.gray(`v${mod.version}`)}  ${sourceLabel}${devLabel}`
      )
    }

    this.log('')
    this.log(pc.gray(`${modules.length} module(s) installed`))
  }
}
