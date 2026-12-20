import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'

import es from '../locales/es.json'
import en from '../locales/en.json'
import de from '../locales/de.json'
import { isLocale, localizePath, ROOT_LOCALE, splitLocale, type Locale } from '../i18n/paths'

export type { Locale } from '../i18n/paths'

type Dictionary = Record<string, unknown>

export interface LanguageContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  translate: (path: string) => string
}

// eslint-disable-next-line react-refresh/only-export-components
export const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

const dictionaries: Record<Locale, Dictionary> = { es, en, de }

const STORAGE_KEY = 'locale'

/** The language the visitor picked before, if any. Storage access can throw. */
const readStoredLocale = (): Locale | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return isLocale(stored) ? stored : null
  } catch {
    return null
  }
}

const storeLocale = (locale: Locale) => {
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // Persisting is best-effort; the choice still applies for this visit.
  }
}

/** The first of the browser's preferred languages that the site has. */
const browserLocale = (): Locale | null => {
  for (const language of navigator.languages ?? [navigator.language]) {
    const base = language.split('-')[0]
    if (isLocale(base)) return base
  }
  return null
}

// The root URLs are English. A visitor who lands there but picked another
// language before, or whose browser prefers one, is sent to that version once
// per page load. Search engines crawl in English, so they are never moved.
let checkedPreference = false

interface LanguageProviderProps {
  /**
   * The language in the URL (/es/..., /de/..., or English at the root). The
   * public pages always pass it, so each URL renders in exactly one language
   * and the language switch moves between URLs. Without it (the dashboard),
   * the language comes from the stored choice or the browser.
   */
  urlLocale?: Locale
  children: ReactNode
}

const LanguageProvider = ({ urlLocale, children }: LanguageProviderProps) => {
  const navigate = useNavigate()
  const { pathname, search, hash } = useLocation()
  const [localLocale, setLocalLocale] = useState<Locale>(
    () => readStoredLocale() ?? browserLocale() ?? ROOT_LOCALE,
  )
  const locale = urlLocale ?? localLocale

  const setLocale = useCallback(
    (next: Locale) => {
      storeLocale(next)
      if (!urlLocale) {
        setLocalLocale(next)
        return
      }
      const { path } = splitLocale(pathname)
      navigate(localizePath(`${path}${search}${hash}`, next))
    },
    [urlLocale, pathname, search, hash, navigate],
  )

  useEffect(() => {
    if (urlLocale !== ROOT_LOCALE || checkedPreference) return
    checkedPreference = true
    const preferred = readStoredLocale() ?? browserLocale()
    if (preferred && preferred !== ROOT_LOCALE) {
      navigate(localizePath(`${pathname}${search}${hash}`, preferred), { replace: true })
    }
    // Only the URL the visitor landed on matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the document language in sync so screen readers use the right
  // pronunciation and translation tools detect the page correctly.
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const translate = useCallback(
    (path: string): string => {
      const directory = dictionaries[locale] ?? dictionaries[ROOT_LOCALE]

      const value = path.split('.').reduce<unknown>((obj, key) => {
        if (obj && typeof obj === 'object' && key in obj) {
          return (obj as Record<string, unknown>)[key]
        }
        return undefined
      }, directory)

      return typeof value === 'string' ? value : path
    },
    [locale],
  )

  const value = useMemo(() => ({ locale, setLocale, translate }), [locale, setLocale, translate])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export default LanguageProvider
