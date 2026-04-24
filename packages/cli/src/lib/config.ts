import { readFile, writeFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import type { GlobalConfig, ProjectConfig } from '@buildmate/shared'

export class ConfigManager {
  private configDir: string

  constructor(baseDir?: string) {
    this.configDir = baseDir
      ? join(baseDir, '.buildagentcli')
      : join(homedir(), '.buildagentcli')
    mkdirSync(this.configDir, { recursive: true })
  }

  getConfigDir(): string {
    return this.configDir
  }

  async readGlobalConfig(): Promise<GlobalConfig> {
    const filePath = join(this.configDir, 'config.json')
    try {
      const content = await readFile(filePath, 'utf-8')
      return JSON.parse(content) as GlobalConfig
    } catch {
      return {}
    }
  }

  async writeGlobalConfig(config: GlobalConfig): Promise<void> {
    const filePath = join(this.configDir, 'config.json')
    await writeFile(filePath, JSON.stringify(config, null, 2), 'utf-8')
  }

  async readProjectConfig(projectDir: string): Promise<ProjectConfig> {
    const filePath = join(projectDir, '.buildagentcli.json')
    try {
      const content = await readFile(filePath, 'utf-8')
      return JSON.parse(content) as ProjectConfig
    } catch {
      return {}
    }
  }

  async writeProjectConfig(projectDir: string, config: ProjectConfig): Promise<void> {
    const filePath = join(projectDir, '.buildagentcli.json')
    await writeFile(filePath, JSON.stringify(config, null, 2), 'utf-8')
  }

  async mergeConfig(projectDir?: string): Promise<GlobalConfig & ProjectConfig> {
    const globalConfig = await this.readGlobalConfig()

    if (!projectDir) {
      return globalConfig as GlobalConfig & ProjectConfig
    }

    const projectConfig = await this.readProjectConfig(projectDir)
    return { ...globalConfig, ...projectConfig } as GlobalConfig & ProjectConfig
  }
}
