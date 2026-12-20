import { isRouteErrorResponse, Link, useLocation, useRouteError } from 'react-router'
import LanguageProvider from '../context/LanguageContext'
import UseLanguage from '../hooks/useLanguage'
import useLocalePath from '../hooks/useLocalePath'
import { splitLocale } from '../i18n/paths'

/**
 * Route-level error boundary. Rendered instead of the layout when anything in the
 * route tree throws, so a single bad render degrades to a recoverable page rather
 * than a blank screen. It sits outside the layout, so it brings its own
 * LanguageProvider to show the text in the visitor's language.
 */
const ErrorContent = () => {
  const error = useRouteError()
  const { translate } = UseLanguage()
  const localePath = useLocalePath()

  const status = isRouteErrorResponse(error) ? error.status : null
  const detail = isRouteErrorResponse(error)
    ? error.statusText
    : error instanceof Error
      ? error.message
      : null

  return (
    <main className='flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center'>
      {status && <p className='text-6xl font-bold text-accent'>{status}</p>}
      <h1 className='text-heading text-3xl'>{translate('error-page.title')}</h1>
      <p className='max-w-md text-body'>{translate('error-page.body')}</p>
      {detail && <p className='max-w-md text-sm text-muted-foreground'>{detail}</p>}
      <div className='flex flex-wrap justify-center gap-4'>
        <button
          type='button'
          onClick={() => window.location.reload()}
          className='bg-brand inline-flex min-h-13 cursor-pointer items-center justify-center rounded-xl px-7 font-semibold text-white'
        >
          {translate('error-page.reload')}
        </button>
        <Link
          to={localePath('/')}
          className='inline-flex min-h-13 items-center justify-center rounded-xl border border-white/14 bg-white/3 px-7 font-medium text-foreground transition hover:border-white/28 hover:bg-white/7'
        >
          {translate('error-page.home')}
        </Link>
      </div>
    </main>
  )
}

const ErrorPage = () => {
  // The dashboard's errors land here too; its URLs carry no language prefix,
  // so they read as English, which is the dashboard's language anyway.
  const { locale } = splitLocale(useLocation().pathname)
  return (
    <LanguageProvider urlLocale={locale}>
      <ErrorContent />
    </LanguageProvider>
  )
}

export default ErrorPage
