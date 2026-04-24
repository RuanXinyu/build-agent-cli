import { defineConfig } from 'tsup'
import { globSync } from 'node:fs'

const entryPatterns = ['src/commands/**/*.ts', 'src/hooks/**/*.ts']
const entry = entryPatterns.flatMap((p) => globSync(p))

// If no commands/hooks yet, use a placeholder so the build doesn't fail
if (entry.length === 0) {
  entry.push('src/index.ts')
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
