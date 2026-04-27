import { Args } from '@oclif/core'
import { BaseCommand, Spinner } from '@buildmate/shared'
import { execFileSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { platform } from 'node:os'

const TOOLS = ['nodejs', 'git', 'python'] as const

export default class ToolsInstall extends BaseCommand<typeof ToolsInstall> {
  static description = 'Install a development tool (nodejs, git, python)'
  static examples = [
    '<%= config.bin %> tools:install nodejs',
    '<%= config.bin %> tools:install git',
    '<%= config.bin %> tools:install python',
  ]

  static args = {
    tool: Args.string({
      description: 'Tool to install (nodejs, git, python)',
      required: true,
      options: [...TOOLS],
    }),
  }

  public async run(): Promise<void> {
    const { args } = await this.parse(ToolsInstall)
    const tool = args.tool

    const scriptPath = getScriptPath(tool)
    const spinner = new Spinner(`Installing ${tool}...`)
    spinner.start()

    try {
      if (platform() === 'win32') {
        execFileSync('powershell.exe', [
          '-ExecutionPolicy', 'Bypass',
          '-NoProfile',
          '-File', scriptPath,
        ], { stdio: 'pipe', timeout: 300_000 })
      } else {
        execFileSync('bash', [scriptPath], {
          stdio: 'pipe',
          timeout: 300_000,
        })
      }
      spinner.succeed(`${tool} installed successfully.`)
    } catch (err: any) {
      spinner.fail(`Failed to install ${tool}.`)
      const stderr = err.stderr?.toString().trim()
      if (stderr) {
        this.error(stderr)
      } else {
        this.error(err.message)
      }
    }
  }
}

function getScriptPath(tool: string): string {
  const ext = platform() === 'win32' ? 'install.ps1' : 'install.sh'
  const thisDir = dirname(fileURLToPath(import.meta.url))
  const pkgRoot = join(thisDir, '..', '..', '..')
  return join(pkgRoot, 'src', 'scripts', tool, ext)
}
