import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Logger } from '../logger.js'

describe('Logger', () => {
  let logger: Logger
  let stdoutSpy: ReturnType<typeof vi.spyOn>
  let stderrSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    logger = new Logger()
    stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
    stderrSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
  })

  it('info prints message', () => {
    logger.info('hello')
    expect(stdoutSpy).toHaveBeenCalled()
    const output = stdoutSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('hello')
  })

  it('success prints message', () => {
    logger.success('done')
    expect(stdoutSpy).toHaveBeenCalled()
    const output = stdoutSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('done')
  })

  it('warn prints message', () => {
    logger.warn('caution')
    expect(stderrSpy).toHaveBeenCalled()
    const output = stderrSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('caution')
  })

  it('error prints message', () => {
    logger.error('failed')
    expect(stderrSpy).toHaveBeenCalled()
    const output = stderrSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('failed')
  })

  it('debug does not print by default', () => {
    logger.debug('hidden')
    expect(stdoutSpy).not.toHaveBeenCalled()
    expect(stderrSpy).not.toHaveBeenCalled()
  })

  it('debug prints when verbose is enabled', () => {
    const verboseLogger = new Logger({ verbose: true })
    verboseLogger.debug('visible')
    expect(stdoutSpy).toHaveBeenCalled()
    const output = stdoutSpy.mock.calls.map(c => c[0]).join('')
    expect(output).toContain('visible')
  })
})
