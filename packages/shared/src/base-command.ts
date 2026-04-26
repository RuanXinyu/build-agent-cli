import { Command, Flags, Interfaces } from '@oclif/core'
import { ConfigManager } from './config.js'
import { AuthManager } from './auth.js'
import type { GlobalConfig, ProjectConfig } from './types.js'

export type Flags<T extends typeof Command> = Interfaces.InferredFlags<typeof BaseCommand['baseFlags'] & T['flags']>
export type Args<T extends typeof Command> = Interfaces.InferredArgs<T['args']>

export abstract class BaseCommand<T extends typeof Command> extends Command {
  static baseFlags = {
    verbose: Flags.boolean({ char: 'v', description: 'Show verbose output' }),
  }

  protected flags!: Flags<T>
  protected args!: Args<T>

  private _configManager?: ConfigManager
  private _authManager?: AuthManager
  private _userConfig?: GlobalConfig & ProjectConfig

  get configManager(): ConfigManager {
    if (!this._configManager) {
      this._configManager = new ConfigManager(this.config.configDir)
    }
    return this._configManager
  }

  get authManager(): AuthManager {
    if (!this._authManager) {
      this._authManager = new AuthManager(this.configManager)
    }
    return this._authManager
  }

  async getUserConfig(): Promise<GlobalConfig & ProjectConfig> {
    if (!this._userConfig) {
      this._userConfig = await this.configManager.mergeConfig()
    }
    return this._userConfig
  }

  public async init(): Promise<void> {
    await super.init()
    const { args, flags } = await this.parse({
      flags: this.ctor.flags,
      baseFlags: (super.ctor as typeof BaseCommand).baseFlags,
      args: this.ctor.args,
      strict: this.ctor.strict,
    })
    this.flags = flags as Flags<T>
    this.args = args as Args<T>
  }
}
