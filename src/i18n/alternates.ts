import { LOCALES, localizePath, ROOT_LOCALE } from './paths'

export const SITE_URL = 'https://www.gabrielmayorga.dev'

/**
 * hreflang links for a page: one per language plus x-default (English, at the
 * root). Every language version lists all of them, itself included, which is
 * what search engines expect. `path` is the root path, e.g. '/projects'.
 */
export function alternateLinks(path: string): { hreflang: string; href: string }[] {
  return [
    ...LOCALES.map((locale) => ({
      hreflang: locale,
      href: `${SITE_URL}${localizePath(path, locale)}`,
    })),
    { hreflang: 'x-default', href: `${SITE_URL}${localizePath(path, ROOT_LOCALE)}` },
  ]
}
