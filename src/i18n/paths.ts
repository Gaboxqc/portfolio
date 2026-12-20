/**
 * Language URLs: English lives at the root (/projects), Spanish and German
 * under a prefix (/es/projects, /de/projects). Pure functions, shared by the
 * app and the build-time pre-renderer.
 */
export const LOCALES = ['en', 'es', 'de'] as const
export type Locale = (typeof LOCALES)[number]

/** The language served without a prefix, and the x-default for hreflang. */
export const ROOT_LOCALE: Locale = 'en'

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value)

/** Values for og:locale. */
export const OG_LOCALES: Record<Locale, string> = { en: 'en_US', es: 'es_ES', de: 'de_DE' }

/**
 * Turns a root path ('/', '/projects', '/#work') into the same page in
 * `locale`: '/es', '/es/projects', '/es#work'.
 */
export function localizePath(path: string, locale: Locale): string {
  if (locale === ROOT_LOCALE) return path
  const hashAt = path.indexOf('#')
  const pathname = hashAt === -1 ? path : path.slice(0, hashAt)
  const hash = hashAt === -1 ? '' : path.slice(hashAt)
  return `/${locale}${pathname === '/' ? '' : pathname}${hash}`
}

/** Splits '/es/projects' into { locale: 'es', path: '/projects' }. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const match = pathname.match(/^\/(es|de)(?=\/|$)(.*)$/)
  if (!match) return { locale: ROOT_LOCALE, path: pathname }
  return { locale: match[1] as Locale, path: match[2] || '/' }
}
