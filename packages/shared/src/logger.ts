import pc from 'picocolors'

export interface LoggerOptions {
  verbose?: boolean
}

export class Logger {
  private verbose: boolean

  constructor(options: LoggerOptions = {}) {
    this.verbose = options.verbose ?? false
  }

  info(message: string): void {
    process.stdout.write(`${message}\n`)
  }

  success(message: string): void {
    process.stdout.write(`${pc.green(message)}\n`)
  }

  warn(message: string): void {
    process.stderr.write(`${pc.yellow(message)}\n`)
  }

  error(message: string): void {
    process.stderr.write(`${pc.red(message)}\n`)
  }

  debug(message: string): void {
    if (this.verbose) {
      process.stdout.write(`${pc.gray(message)}\n`)
    }
  }
}
