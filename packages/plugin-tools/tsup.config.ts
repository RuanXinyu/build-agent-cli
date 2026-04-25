import { defineConfig } from 'tsup'
import { globSync } from 'node:fs'

const entryPatterns = ['src/commands/**/*.ts']
const entries = entryPatterns.flatMap((p) => globSync(p))

const entry: Record<string, string> = {}
for (const filePath of entries) {
  const normalized = filePath.replace(/\\/g, '/')
  const key = normalized.replace(/^src\/commands\//, 'commands/').replace(/\.ts$/, '')
  entry[key] = filePath
}

export default defineConfig({
  entry: Object.keys(entry).length > 0 ? entry : { 'index': 'src/index.ts' },
  outDir: 'dist',
  format: ['esm'],
  dts: false,
  clean: true,
  sourcemap: true,
  splitting: true,
})
