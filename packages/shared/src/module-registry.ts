import { readFile, writeFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import type { ModuleRegistryEntry, ModuleRegistry as ModuleRegistryType } from './types.js'
import { ModuleError } from './errors.js'

const DEFAULT_REGISTRY: ModuleRegistryType = {
  version: 1,
  modules: [],
}

export class ModuleRegistry {
  private filePath: string

  constructor(baseDir: string) {
    const registryDir = join(baseDir, '.buildagentcli')
    mkdirSync(registryDir, { recursive: true })
    this.filePath = join(registryDir, 'modules.json')
  }

  private async read(): Promise<ModuleRegistryType> {
    try {
      const content = await readFile(this.filePath, 'utf-8')
      return JSON.parse(content) as ModuleRegistryType
    } catch {
      return { version: DEFAULT_REGISTRY.version, modules: [] }
    }
  }

  private async write(data: ModuleRegistryType): Promise<void> {
    await writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf-8')
  }

  async listModules(): Promise<ModuleRegistryEntry[]> {
    const data = await this.read()
    return data.modules
  }

  async getModule(id: string): Promise<ModuleRegistryEntry | undefined> {
    const data = await this.read()
    return data.modules.find(m => m.id === id)
  }

  async addModule(entry: ModuleRegistryEntry): Promise<void> {
    const data = await this.read()
    const idx = data.modules.findIndex(m => m.id === entry.id)
    if (idx >= 0) {
      data.modules[idx] = entry
    } else {
      data.modules.push(entry)
    }
    await this.write(data)
  }

  async removeModule(id: string): Promise<void> {
    const data = await this.read()
    const idx = data.modules.findIndex(m => m.id === id)
    if (idx === -1) {
      throw new ModuleError(`Module '${id}' is not installed`)
    }
    data.modules.splice(idx, 1)
    await this.write(data)
  }

  async updateModule(id: string, updates: Partial<ModuleRegistryEntry>): Promise<void> {
    const data = await this.read()
    const idx = data.modules.findIndex(m => m.id === id)
    if (idx === -1) {
      throw new ModuleError(`Module '${id}' is not installed`)
    }
    data.modules[idx] = { ...data.modules[idx], ...updates }
    await this.write(data)
  }
}
