import { useCallback } from 'react'
import useLanguage from './useLanguage'
import { localizePath } from '../i18n/paths'

/** Maps a root path ('/projects') to the current language's URL ('/es/projects'). */
const useLocalePath = () => {
  const { locale } = useLanguage()
  return useCallback((path: string) => localizePath(path, locale), [locale])
}

export default useLocalePath
