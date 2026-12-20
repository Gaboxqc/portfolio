import type { Translation } from '../types'

/**
 * URL slug for a project page, from its English title: "Hangman Game" ->
 * "hangman-game". Shared by the app and the pre-renderer, so links and the
 * generated files always agree. Renaming a project in the dashboard changes
 * its URL.
 */
function projectSlug(translations: Translation[] = []): string {
  const title =
    translations.find((t) => t.language_code === 'en')?.title ?? translations[0]?.title ?? ''
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export default projectSlug
