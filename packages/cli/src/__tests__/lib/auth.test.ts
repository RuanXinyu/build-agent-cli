import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { AuthManager } from '../../lib/auth.js'
import { ConfigManager } from '../../lib/config.js'

describe('AuthManager', () => {
  let testDir: string
  let configManager: ConfigManager
  let authManager: AuthManager

  beforeEach(() => {
    testDir = join(tmpdir(), `bac-test-auth-${Date.now()}`)
    mkdirSync(testDir, { recursive: true })
    configManager = new ConfigManager(testDir)
    authManager = new AuthManager(configManager)
  })

  afterEach(() => {
    rmSync(testDir, { recursive: true, force: true })
  })

  it('sets a token', async () => {
    await authManager.setToken('default', 'my-secret-token', 'Default token')
    const token = await authManager.getToken('default')
    expect(token).toBe('my-secret-token')
  })

  it('throws AuthError when token not found', async () => {
    const { AuthError } = await import('@buildmate/shared')
    await expect(authManager.getToken('nonexistent')).rejects.toThrow(AuthError)
  })

  it('lists token names', async () => {
    await authManager.setToken('default', 'token1', 'First')
    await authManager.setToken('gitlab', 'token2', 'Second')

    const names = await authManager.listTokenNames()
    expect(names).toContain('default')
    expect(names).toContain('gitlab')
  })

  it('removes a token', async () => {
    await authManager.setToken('default', 'my-token', 'Test')
    await authManager.removeToken('default')

    const { AuthError } = await import('@buildmate/shared')
    await expect(authManager.getToken('default')).rejects.toThrow(AuthError)
  })

  it('returns token description', async () => {
    await authManager.setToken('gitlab', 'abc123', 'GitLab CI Token')
    const entry = await authManager.getTokenEntry('gitlab')
    expect(entry.description).toBe('GitLab CI Token')
  })
})
