import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { hostname } from 'node:os'
import { AuthError } from './errors.js'
import { type TokenEntry, type AuthConfig } from './types.js'
import { ConfigManager } from './config.js'

const ALGORITHM = 'aes-256-gcm'
const KEY_LENGTH = 32

function deriveKey(): Buffer {
  const machineId = hostname() + process.cwd()
  return scryptSync(machineId, 'buildagentcli-salt', KEY_LENGTH)
}

function encrypt(text: string): string {
  const key = deriveKey()
  const iv = randomBytes(16)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag().toString('hex')
  return `${iv.toString('hex')}:${authTag}:${encrypted}`
}

function decrypt(encryptedText: string): string {
  const key = deriveKey()
  const parts = encryptedText.split(':')
  const iv = Buffer.from(parts[0], 'hex')
  const authTag = Buffer.from(parts[1], 'hex')
  const encrypted = parts[2]
  const decipher = createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(authTag)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  return decrypted
}

export class AuthManager {
  constructor(private configManager: ConfigManager) {}

  private async readAuthConfig(): Promise<AuthConfig> {
    const config = await this.configManager.readGlobalConfig()
    return config.auth ?? { tokens: {} }
  }

  private async writeAuthConfig(auth: AuthConfig): Promise<void> {
    const config = await this.configManager.readGlobalConfig()
    config.auth = auth
    await this.configManager.writeGlobalConfig(config)
  }

  async setToken(name: string, value: string, description?: string): Promise<void> {
    const auth = await this.readAuthConfig()
    auth.tokens[name] = {
      value: encrypt(value),
      createdAt: new Date().toISOString(),
      description,
    }
    await this.writeAuthConfig(auth)
  }

  async getToken(name: string): Promise<string> {
    const entry = await this.getTokenEntry(name)
    return decrypt(entry.value)
  }

  async getTokenEntry(name: string): Promise<TokenEntry> {
    const auth = await this.readAuthConfig()
    const entry = auth.tokens[name]
    if (!entry) {
      throw new AuthError(`Token '${name}' not found`, [
        `Run 'bac auth:token:set ${name} <value>' to add it`,
        `Run 'bac auth:token:list' to see available tokens`,
      ])
    }
    return entry
  }

  async listTokenNames(): Promise<string[]> {
    const auth = await this.readAuthConfig()
    return Object.keys(auth.tokens)
  }

  async removeToken(name: string): Promise<void> {
    const auth = await this.readAuthConfig()
    if (!auth.tokens[name]) {
      throw new AuthError(`Token '${name}' not found`)
    }
    delete auth.tokens[name]
    await this.writeAuthConfig(auth)
  }
}
