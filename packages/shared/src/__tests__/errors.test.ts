import { describe, it, expect } from 'vitest'
import {
  BuildAgentError,
  AuthError,
  ModuleError,
  ScriptError,
  ConfigError,
} from '../errors.js'

describe('BuildAgentError', () => {
  it('creates error with all properties', () => {
    const err = new BuildAgentError('something failed', 'TEST_ERROR', 1, ['try again'])
    expect(err.message).toBe('something failed')
    expect(err.code).toBe('TEST_ERROR')
    expect(err.exitCode).toBe(1)
    expect(err.suggestions).toEqual(['try again'])
    expect(err).toBeInstanceOf(Error)
    expect(err).toBeInstanceOf(BuildAgentError)
  })

  it('creates error without suggestions', () => {
    const err = new BuildAgentError('fail', 'ERR', 1)
    expect(err.suggestions).toBeUndefined()
  })
})

describe('AuthError', () => {
  it('creates auth error with correct defaults', () => {
    const err = new AuthError('login failed')
    expect(err.code).toBe('AUTH_ERROR')
    expect(err.exitCode).toBe(10)
    expect(err).toBeInstanceOf(BuildAgentError)
  })
})

describe('ModuleError', () => {
  it('creates module error with correct defaults', () => {
    const err = new ModuleError('module not found')
    expect(err.code).toBe('MODULE_ERROR')
    expect(err.exitCode).toBe(20)
    expect(err).toBeInstanceOf(BuildAgentError)
  })
})

describe('ScriptError', () => {
  it('creates script error with correct defaults', () => {
    const err = new ScriptError('script failed')
    expect(err.code).toBe('SCRIPT_ERROR')
    expect(err.exitCode).toBe(30)
    expect(err).toBeInstanceOf(BuildAgentError)
  })
})

describe('ConfigError', () => {
  it('creates config error with correct defaults', () => {
    const err = new ConfigError('invalid config')
    expect(err.code).toBe('CONFIG_ERROR')
    expect(err.exitCode).toBe(40)
    expect(err).toBeInstanceOf(BuildAgentError)
  })
})
