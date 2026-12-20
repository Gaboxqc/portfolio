import { describe, expect, it } from 'vitest'
import { localizePath, splitLocale } from './paths'

describe('localizePath', () => {
  it('leaves English at the root', () => {
    expect(localizePath('/projects', 'en')).toBe('/projects')
    expect(localizePath('/', 'en')).toBe('/')
  })

  it('prefixes the other languages', () => {
    expect(localizePath('/', 'es')).toBe('/es')
    expect(localizePath('/projects/statpitch', 'de')).toBe('/de/projects/statpitch')
    expect(localizePath('/#work', 'es')).toBe('/es#work')
  })
})

describe('splitLocale', () => {
  it('reads the prefix', () => {
    expect(splitLocale('/es')).toEqual({ locale: 'es', path: '/' })
    expect(splitLocale('/de/projects')).toEqual({ locale: 'de', path: '/projects' })
  })

  it('treats anything else as English', () => {
    expect(splitLocale('/projects')).toEqual({ locale: 'en', path: '/projects' })
    expect(splitLocale('/espresso')).toEqual({ locale: 'en', path: '/espresso' })
  })
})
