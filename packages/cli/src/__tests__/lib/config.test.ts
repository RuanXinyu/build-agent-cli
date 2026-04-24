import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { ConfigManager } from '../../lib/config.js'

describe('ConfigManager', () => {
  let testDir: string
  let manager: ConfigManager

  beforeEach(() => {
    testDir = join(tmpdir(), `bac-test-config-${Date.now()}`)
    mkdirSync(testDir, { recursive: true })
    manager = new ConfigManager(testDir)
  })

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true })
  })

  it('creates config directory on init', () => {
    const configDir = join(testDir, '.buildagentcli')
    expect(existsSync(configDir)).toBe(true)
  })

  it('reads empty config as empty object', async () => {
    const config = await manager.readGlobalConfig()
    expect(config).toEqual({})
  })

  it('writes and reads global config', async () => {
    await manager.writeGlobalConfig({ registry: 'https://npm.example.com' })
    const config = await manager.readGlobalConfig()
    expect(config.registry).toBe('https://npm.example.com')
  })

  it('merges global and project config', async () => {
    await manager.writeGlobalConfig({
      registry: 'https://global.example.com',
      cache: { ttl: 3600 },
    })

    const projectDir = join(testDir, 'project')
    mkdirSync(projectDir, { recursive: true })
    await manager.writeProjectConfig(projectDir, {
      defaults: { deploy: { env: 'staging' } },
    })

    const merged = await manager.mergeConfig(projectDir)
    expect(merged.registry).toBe('https://global.example.com')
    expect(merged.defaults?.deploy?.env).toBe('staging')
  })

  it('project config overrides global config for same key', async () => {
    await manager.writeGlobalConfig({
      registry: 'https://global.example.com',
    })

    const projectDir = join(testDir, 'project')
    mkdirSync(projectDir, { recursive: true })
    await manager.writeProjectConfig(projectDir, {
      registry: 'https://project.example.com',
    })

    const merged = await manager.mergeConfig(projectDir)
    expect(merged.registry).toBe('https://project.example.com')
  })
})
