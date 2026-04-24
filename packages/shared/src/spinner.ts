import ora from 'ora'
import type { Ora } from 'ora'

export class Spinner {
  private ora: Ora
  private active: boolean = false

  constructor(text: string) {
    this.ora = ora({ text, discardStdin: false })
  }

  start(text?: string): this {
    if (text) this.ora.text = text
    this.ora.start()
    this.active = true
    return this
  }

  stop(): this {
    this.ora.stop()
    this.active = false
    return this
  }

  succeed(text?: string): this {
    this.ora.succeed(text)
    this.active = false
    return this
  }

  fail(text?: string): this {
    this.ora.fail(text)
    this.active = false
    return this
  }

  warn(text?: string): this {
    this.ora.warn(text)
    this.active = false
    return this
  }

  info(text?: string): this {
    this.ora.info(text)
    this.active = false
    return this
  }

  updateText(text: string): this {
    this.ora.text = text
    return this
  }

  isActive(): boolean {
    return this.active
  }
}
