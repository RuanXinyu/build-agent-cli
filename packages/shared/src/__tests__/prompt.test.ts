import { describe, it, expect, vi } from 'vitest'
import { Prompt } from '../prompt.js'

vi.mock('@inquirer/prompts', () => ({
  input: vi.fn().mockResolvedValue('test-input'),
  confirm: vi.fn().mockResolvedValue(true),
  select: vi.fn().mockResolvedValue('option-a'),
  password: vi.fn().mockResolvedValue('secret'),
}))

describe('Prompt', () => {
  it('input calls inquirer input', async () => {
    const result = await Prompt.input({ message: 'name?' })
    expect(result).toBe('test-input')
  })

  it('confirm calls inquirer confirm', async () => {
    const result = await Prompt.confirm({ message: 'yes?' })
    expect(result).toBe(true)
  })

  it('select calls inquirer select', async () => {
    const result = await Prompt.select({
      message: 'pick one',
      choices: [
        { name: 'A', value: 'option-a' },
        { name: 'B', value: 'option-b' },
      ],
    })
    expect(result).toBe('option-a')
  })

  it('password calls inquirer password', async () => {
    const result = await Prompt.password({ message: 'token?' })
    expect(result).toBe('secret')
  })
})
