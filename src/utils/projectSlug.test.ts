import { describe, expect, it } from 'vitest'
import projectSlug from './projectSlug'
import metaDescription from './metaDescription'

const t = (title: string, language_code = 'en') => ({ title, description: '', language_code })

describe('projectSlug', () => {
  it('uses the English title', () => {
    expect(projectSlug([t('Juego del ahorcado', 'es'), t('Hangman Game')])).toBe('hangman-game')
  })

  it('drops accents and symbols', () => {
    expect(projectSlug([t('Café & Más: v2!')])).toBe('cafe-mas-v2')
  })

  it('falls back to the first title when there is no English one', () => {
    expect(projectSlug([t('Vendedor', 'es')])).toBe('vendedor')
  })
})

describe('metaDescription', () => {
  it('keeps short text as it is', () => {
    expect(metaDescription('  A short   line. ')).toBe('A short line.')
  })

  it('cuts long text on a word boundary', () => {
    const out = metaDescription('word '.repeat(60))
    expect(out.length).toBeLessThanOrEqual(155)
    expect(out.endsWith('word…')).toBe(true)
  })
})
