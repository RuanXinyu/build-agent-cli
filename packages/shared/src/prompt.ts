import { input, confirm, select, password } from '@inquirer/prompts'

type InputConfig = Parameters<typeof input>[0]
type ConfirmConfig = Parameters<typeof confirm>[0]
type SelectConfig<T> = Parameters<typeof select<T>>[0]
type PasswordConfig = Parameters<typeof password>[0]

export const Prompt: {
  input(options: InputConfig): Promise<string>
  confirm(options: ConfirmConfig): Promise<boolean>
  select<T>(options: SelectConfig<T>): Promise<T>
  password(options: PasswordConfig): Promise<string>
} = {
  input(options: InputConfig): Promise<string> {
    return input(options)
  },

  confirm(options: ConfirmConfig): Promise<boolean> {
    return confirm(options)
  },

  select<T>(options: SelectConfig<T>): Promise<T> {
    return select(options) as Promise<T>
  },

  password(options: PasswordConfig): Promise<string> {
    return password(options)
  },
}
