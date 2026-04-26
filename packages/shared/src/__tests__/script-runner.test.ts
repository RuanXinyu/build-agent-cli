import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ScriptRunner } from '../script-runner.js'
import { execa } from 'execa'
import { ScriptError } from '../errors.js'

vi.mock('execa')

describe('ScriptRunner', () => {
  let runner: ScriptRunner

  beforeEach(() => {
    runner = new ScriptRunner()
    vi.mocked(execa).mockReset()
  })

  it('runs a shell script successfully', async () => {
    vi.mocked(execa).mockResolvedValueOnce({
      stdout: 'build output',
      stderr: '',
      exitCode: 0,
    } as any)

    const result = await runner.run({
      type: 'shell',
      path: '/tmp/test.sh',
      args: ['--flag'],
    })
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe('build output')
    expect(execa).toHaveBeenCalledWith(
      'bash',
      ['/tmp/test.sh', '--flag'],
      expect.objectContaining({})
    )
  })

  it('runs a python script with python3', async () => {
    vi.mocked(execa).mockResolvedValueOnce({
      stdout: 'py output',
      stderr: '',
      exitCode: 0,
    } as any)

    const result = await runner.run({
      type: 'python',
      path: '/tmp/test.py',
    })
    expect(result.exitCode).toBe(0)
    expect(execa).toHaveBeenCalledWith(
      'python3',
      ['/tmp/test.py'],
      expect.any(Object)
    )
  })

  it('passes environment variables', async () => {
    vi.mocked(execa).mockResolvedValueOnce({
      stdout: '',
      stderr: '',
      exitCode: 0,
    } as any)

    await runner.run({
      type: 'shell',
      path: '/tmp/test.sh',
      env: { MY_VAR: 'hello' },
    })
    expect(execa).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Array),
      expect.objectContaining({
        env: expect.objectContaining({ MY_VAR: 'hello' }),
      })
    )
  })

  it('passes cwd option', async () => {
    vi.mocked(execa).mockResolvedValueOnce({
      stdout: '',
      stderr: '',
      exitCode: 0,
    } as any)

    await runner.run({
      type: 'shell',
      path: '/tmp/test.sh',
      cwd: '/home/user/project',
    })
    expect(execa).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Array),
      expect.objectContaining({
        cwd: '/home/user/project',
      })
    )
  })

  it('throws ScriptError on non-zero exit code', async () => {
    vi.mocked(execa).mockResolvedValueOnce({
      stdout: 'partial output',
      stderr: 'error message',
      exitCode: 1,
    } as any)

    await expect(
      runner.run({
        type: 'shell',
        path: '/tmp/fail.sh',
      })
    ).rejects.toThrow(ScriptError)
  })

  it('throws ScriptError on timeout', async () => {
    const err = new Error('timed out') as any
    err.killed = true
    err.signal = 'SIGTERM'
    vi.mocked(execa).mockRejectedValueOnce(err)

    await expect(
      runner.run({
        type: 'shell',
        path: '/tmp/slow.sh',
        timeout: 1000,
      })
    ).rejects.toThrow(ScriptError)
  })

  it('throws ScriptError when command not found', async () => {
    vi.mocked(execa).mockRejectedValueOnce(
      new Error('ENOENT: python3 not found')
    )

    await expect(
      runner.run({
        type: 'python',
        path: '/tmp/test.py',
      })
    ).rejects.toThrow(ScriptError)
  })

  it('runs a js script with node', async () => {
    vi.mocked(execa).mockResolvedValueOnce({
      stdout: 'js output',
      stderr: '',
      exitCode: 0,
    } as any)

    const result = await runner.run({
      type: 'js',
      path: '/tmp/test.js',
      args: ['--arg1'],
    })
    expect(result.exitCode).toBe(0)
    expect(result.stdout).toBe('js output')
    expect(execa).toHaveBeenCalledWith(
      'node',
      ['/tmp/test.js', '--arg1'],
      expect.any(Object)
    )
  })
})
