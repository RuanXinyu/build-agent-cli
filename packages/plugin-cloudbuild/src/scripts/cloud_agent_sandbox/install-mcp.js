#!/usr/bin/env node

import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

// MCP servers to install and configure
const MCP_SERVERS = [
  {
    name: 'filesystem',
    package: '@modelcontextprotocol/server-filesystem',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem', process.cwd()],
  },
]

const CONFIG_PATH = join(homedir(), '.claude', 'claude_desktop_config.json')

function readConfig() {
  if (!existsSync(CONFIG_PATH)) {
    return { mcpServers: {} }
  }
  try {
    return JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'))
  } catch {
    return { mcpServers: {} }
  }
}

function writeConfig(config) {
  const dir = join(CONFIG_PATH, '..')
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8')
}

function installPackages() {
  for (const server of MCP_SERVERS) {
    console.log(`  Installing ${server.package}...`)
    try {
      execSync(`npm install -g ${server.package}`, {
        stdio: 'pipe',
        timeout: 120_000,
      })
      console.log(`  Installed ${server.package}`)
    } catch (err) {
      // npx-based servers don't need global install; skip gracefully
      console.log(`  Skipped global install for ${server.package} (will use npx)`)
    }
  }
}

function configureServers() {
  const config = readConfig()
  if (!config.mcpServers) {
    config.mcpServers = {}
  }

  for (const server of MCP_SERVERS) {
    config.mcpServers[server.name] = {
      command: server.command,
      args: server.args,
    }
    console.log(`  Configured MCP server: ${server.name}`)
  }

  writeConfig(config)
  console.log(`  Config written to ${CONFIG_PATH}`)
}

console.log('Installing MCP server packages...')
installPackages()

console.log('Configuring MCP servers...')
configureServers()

console.log('MCP setup complete.')
