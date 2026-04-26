import { execa } from 'execa'
import { ScriptError } from './errors.js'
import type { ScriptOptions, ScriptResult } from './types.js'

const INTERPRETERS: Record<string, string> = {
  shell: 'bash',
  python: 'python3',
  js: 'node',
}

export class ScriptRunner {
  async run(options: ScriptOptions): Promise<ScriptResult> {
    const { type, path, args = [], env, cwd, timeout } = options

    const command = (type === 'node' || type === 'js') ? 'node' : INTERPRETERS[type]
    const commandArgs = [path, ...args]

    try {
      const result = await execa(command, commandArgs, {
        cwd,
        env: { ...process.env, ...env },
        timeout,
        reject: false,
      })

      if (result.exitCode !== 0) {
        throw new ScriptError(
          `Script exited with code ${result.exitCode}`,
          [`Check the script: ${path}`, `stderr: ${result.stderr || '(empty)'}`]
        )
      }

      return {
        exitCode: result.exitCode,
        stdout: result.stdout,
        stderr: result.stderr,
      }
    } catch (err: any) {
      if (err instanceof ScriptError) throw err

      if (err.killed && err.signal === 'SIGTERM') {
        throw new ScriptError(
          `Script timed out after ${timeout}ms`,
          [`Increase timeout or optimize the script: ${path}`]
        )
      }

      throw new ScriptError(
        `Failed to execute script: ${err.message}`,
        [`Check the script path: ${path}`]
      )
    }
  }
}
