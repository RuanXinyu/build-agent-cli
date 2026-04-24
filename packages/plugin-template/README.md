# @buildmate/commands-PLACEHOLDER

> Replace PLACEHOLDER with your department name.

## Getting Started

1. Replace all `PLACEHOLDER` strings in:
   - `package.json` (name, description)
   - `module.json` (id, name, department, description, topics)
   - `src/commands/hello.ts` (command description, examples)

2. Add your commands in `src/commands/`:
   - `src/commands/<topic>/<action>.ts` for topic commands
   - `src/commands/<name>.ts` for top-level commands

3. Register topics in `package.json` under `oclif.topics`

4. Add built-in scripts in `src/scripts/` if needed

5. Update `module.json` with your script paths and dependencies

## Building

```bash
pnpm build
```

## Testing Locally

```bash
bac module:install ./packages/commands-PLACEHOLDER --dev
```
