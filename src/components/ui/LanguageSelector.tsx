import useLanguage from '../../hooks/useLanguage'
import type { Locale } from '../../context/LanguageContext'

// Ordered as visitors are most likely to need them; the label is the
// language's own name so a screen reader announces it correctly.
const languages: { code: Locale; short: string; name: string }[] = [
  { code: 'en', short: 'EN', name: 'English' },
  { code: 'es', short: 'ES', name: 'Español' },
  { code: 'de', short: 'DE', name: 'Deutsch' },
]

const LanguageSelector = () => {
  const { locale, setLocale, translate } = useLanguage()

  return (
    <div
      role='group'
      aria-label={translate('navbar.language')}
      className='flex rounded-full border border-border-strong bg-card/70 p-[3px]'
    >
      {languages.map((language) => {
        const active = language.code === locale
        return (
          <button
            key={language.code}
            type='button'
            lang={language.code}
            aria-label={language.name}
            aria-pressed={active}
            onClick={() => setLocale(language.code)}
            className={`min-h-9 min-w-10 cursor-pointer rounded-full px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              active ? 'bg-brand text-white' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {language.short}
          </button>
        )
      })}
    </div>
  )
}

export default LanguageSelector
