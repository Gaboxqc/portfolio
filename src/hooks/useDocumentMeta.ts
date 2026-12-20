import { useEffect } from 'react'
import useLanguage from './useLanguage'
import { alternateLinks, SITE_URL } from '../i18n/alternates'
import { localizePath, OG_LOCALES } from '../i18n/paths'

const SITE_NAME = 'Gabriel Mayorga'

interface DocumentMeta {
  /** Page title, without the site name suffix. */
  title: string
  /**
   * Overrides the "<title> — <site name>" pattern. The home page uses it to put
   * the name first, since searches for the name match the start of titles best.
   */
  fullTitle?: string
  description: string
  /** The page's root path, e.g. '/projects'; the language prefix is added here. */
  path: string
}

const setAttribute = (selector: string, attribute: string, value: string) => {
  document.head.querySelector(selector)?.setAttribute(attribute, value)
}

/**
 * Keeps the document title, description, canonical URL and social tags in sync
 * with the active route. The tags themselves live in index.html so crawlers and
 * link unfurlers that do not run JavaScript still get sensible defaults.
 */
function useDocumentMeta({ title, fullTitle: fullTitleOverride, description, path }: DocumentMeta) {
  const { locale } = useLanguage()

  useEffect(() => {
    const fullTitle = fullTitleOverride ?? `${title} — ${SITE_NAME}`
    const url = `${SITE_URL}${localizePath(path, locale)}`

    document.title = fullTitle

    setAttribute('meta[name="description"]', 'content', description)
    setAttribute('link[rel="canonical"]', 'href', url)

    setAttribute('meta[property="og:title"]', 'content', fullTitle)
    setAttribute('meta[property="og:description"]', 'content', description)
    setAttribute('meta[property="og:url"]', 'content', url)

    setAttribute('meta[name="twitter:title"]', 'content', fullTitle)
    setAttribute('meta[name="twitter:description"]', 'content', description)
    setAttribute('meta[property="og:locale"]', 'content', OG_LOCALES[locale])

    // The pre-rendered HTML ships these links; client-side navigation keeps
    // them pointing at the current page's language versions.
    document.head
      .querySelectorAll('link[rel="alternate"][hreflang]')
      .forEach((link) => link.remove())
    for (const { hreflang, href } of alternateLinks(path)) {
      const link = document.createElement('link')
      link.rel = 'alternate'
      link.hreflang = hreflang
      link.href = href
      document.head.appendChild(link)
    }
  }, [title, fullTitleOverride, description, path, locale])
}

export default useDocumentMeta
