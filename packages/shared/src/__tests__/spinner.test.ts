import { describe, it, expect } from 'vitest'
import { Spinner } from '../spinner.js'

describe('Spinner', () => {
  it('creates spinner with text', () => {
    const spinner = new Spinner('loading...')
    expect(spinner).toBeDefined()
  })

  it('start returns spinner for chaining', () => {
    const spinner = new Spinner('loading...')
    const result = spinner.start()
    expect(result).toBe(spinner)
    spinner.stop()
  })

  it('succeed calls stop with success', () => {
    const spinner = new Spinner('loading...')
    spinner.start()
    spinner.succeed('done')
  })

  it('fail calls stop with failure', () => {
    const spinner = new Spinner('loading...')
    spinner.start()
    spinner.fail('error')
  })

  it('warn calls stop with warning', () => {
    const spinner = new Spinner('loading...')
    spinner.start()
    spinner.warn('caution')
  })

  it('updateText changes spinner text', () => {
    const spinner = new Spinner('old')
    spinner.start()
    spinner.updateText('new')
    spinner.stop()
  })
})
