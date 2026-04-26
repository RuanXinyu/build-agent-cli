// ===== 脚本执行相关类型 =====

export type ScriptType = 'node' | 'shell' | 'python' | 'js'

export interface ScriptOptions {
  type: ScriptType
  path: string
  args?: string[]
  env?: Record<string, string>
  cwd?: string
  timeout?: number
}

export interface ScriptResult {
  exitCode: number
  stdout: string
  stderr: string
}

// ===== 鉴权相关类型 =====

export interface TokenEntry {
  value: string
  createdAt: string
  description?: string
}

export interface AuthConfig {
  tokens: Record<string, TokenEntry>
}

// ===== 配置相关类型 =====

export interface GlobalConfig {
  registry?: string
  auth?: AuthConfig
  cache?: {
    ttl?: number
    directory?: string
  }
}

export interface ProjectConfig {
  defaults?: Record<string, Record<string, unknown>>
  modules?: Record<string, Record<string, unknown>>
}
