export class BuildAgentError extends Error {
  public readonly code: string
  public readonly exitCode: number
  public readonly suggestions?: string[]

  constructor(message: string, code: string, exitCode: number, suggestions?: string[]) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.exitCode = exitCode
    this.suggestions = suggestions
  }
}

export class AuthError extends BuildAgentError {
  constructor(message: string, suggestions?: string[]) {
    super(message, 'AUTH_ERROR', 10, suggestions)
  }
}

export class ModuleError extends BuildAgentError {
  constructor(message: string, suggestions?: string[]) {
    super(message, 'MODULE_ERROR', 20, suggestions)
  }
}

export class ScriptError extends BuildAgentError {
  constructor(message: string, suggestions?: string[]) {
    super(message, 'SCRIPT_ERROR', 30, suggestions)
  }
}

export class ConfigError extends BuildAgentError {
  constructor(message: string, suggestions?: string[]) {
    super(message, 'CONFIG_ERROR', 40, suggestions)
  }
}
