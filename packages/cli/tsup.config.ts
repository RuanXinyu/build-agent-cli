import { defineConfig } from 'tsup'
import { globSync } from 'node:fs'

const entryPatterns = ['src/commands/**/*.ts', 'src/hooks/**/*.ts']
const entries = entryPatterns.flatMap((p) => globSync(p))

// If no commands/hooks yet, use a placeholder so the build doesn't fail
if (entries.length === 0) {
  entries.push('src/index.ts')
}

// Convert flat file paths into a name-to-path map so tsup produces
// the correct output file names (e.g. auth/login.js, auth/token/set.js)
const entry: Record<string, string> = {}
for (const filePath of entries) {
  // "src/commands/auth/login.ts" -> "auth/login"
  // Normalize Windows backslashes to forward slashes
  const normalized = filePath.replace(/\\/g, '/')
  const key = normalized
    .replace(/^src\/commands\//, '')
    .replace(/^src\/hooks\//, '')
    .replace(/\.ts$/, '')
  entry[key] = filePath
}

export default defineConfig({
  entry,
  outDir: 'dist',
  format: ['esm'],
  dts: false,
  clean: true,
  sourcemap: true,
  splitting: true,
})
