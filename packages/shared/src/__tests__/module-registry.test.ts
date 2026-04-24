import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { ModuleRegistry } from '../module-registry.js'

describe('ModuleRegistry', () => {
  let testDir: string
  let registry: ModuleRegistry

  beforeEach(() => {
    testDir = join(tmpdir(), `bac-test-registry-${randomUUID()}`)
    mkdirSync(testDir, { recursive: true })
    registry = new ModuleRegistry(testDir)
  })

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true })
  })

  it('starts with empty module list', async () => {
    const modules = await registry.listModules()
    expect(modules).toEqual([])
  })

  it('adds a module', async () => {
    await registry.addModule({
      id: '@buildmate/commands-infra',
      version: '1.0.0',
      source: 'npm',
      installedAt: new Date().toISOString(),
    })

    const modules = await registry.listModules()
    expect(modules).toHaveLength(1)
    expect(modules[0].id).toBe('@buildmate/commands-infra')
  })

  it('gets a module by id', async () => {
    await registry.addModule({
      id: '@buildmate/commands-core',
      version: '1.0.0',
      source: 'builtin',
      installedAt: new Date().toISOString(),
    })

    const mod = await registry.getModule('@buildmate/commands-core')
    expect(mod).toBeDefined()
    expect(mod!.version).toBe('1.0.0')
  })

  it('returns undefined for non-existent module', async () => {
    const mod = await registry.getModule('@buildmate/nonexistent')
    expect(mod).toBeUndefined()
  })

  it('removes a module', async () => {
    await registry.addModule({
      id: '@buildmate/test',
      version: '1.0.0',
      source: 'npm',
      installedAt: new Date().toISOString(),
    })

    await registry.removeModule('@buildmate/test')
    const modules = await registry.listModules()
    expect(modules).toHaveLength(0)
  })

  it('updates a module version', async () => {
    await registry.addModule({
      id: '@buildmate/test',
      version: '1.0.0',
      source: 'npm',
      installedAt: new Date().toISOString(),
    })

    await registry.updateModule('@buildmate/test', { version: '2.0.0' })
    const mod = await registry.getModule('@buildmate/test')
    expect(mod!.version).toBe('2.0.0')
  })

  it('replaces module on re-add', async () => {
    await registry.addModule({
      id: '@buildmate/test',
      version: '1.0.0',
      source: 'npm',
      installedAt: new Date().toISOString(),
    })

    await registry.addModule({
      id: '@buildmate/test',
      version: '2.0.0',
      source: 'npm',
      installedAt: new Date().toISOString(),
    })

    const modules = await registry.listModules()
    expect(modules).toHaveLength(1)
    expect(modules[0].version).toBe('2.0.0')
  })
})
