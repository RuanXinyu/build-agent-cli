import { defineConfig } from 'tsup'
import { globSync } from 'node:fs'

const entryPatterns = ['src/commands/**/*.ts', 'src/hooks/**/*.ts']
const entries = entryPatterns.flatMap((p) => globSync(p))

// If no commands/hooks yet, use a placeholder so the build doesn't fail
if (entries.length === 0) {
  entries.push('src/index.ts')
}

// Convert to name-to-path map. Outputs go to dist/commands/ so oclif
// command discovery only scans that directory, ignoring shared chunks.
const entry: Record<string, string> = {}
for (const filePath of entries) {
  const normalized = filePath.replace(/\\/g, '/')
  let key = normalized
    .replace(/^src\/commands\//, 'commands/')
    .replace(/^src\/hooks\//, 'hooks/')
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
