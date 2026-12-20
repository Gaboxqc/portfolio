import { Suspense } from 'react'
import { Outlet } from 'react-router'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import LanguageProvider from './context/LanguageContext'
import { useScrollRestoration } from './hooks/useScrollRestoration'
import type { Locale } from './i18n/paths'

interface LayoutProps {
  /** The language of this route tree, from its URL prefix. */
  locale: Locale
}

const Layout = ({ locale }: LayoutProps) => {
  useScrollRestoration()
  return (
    <LanguageProvider urlLocale={locale}>
      <div>
        <header>
          <Navbar />
        </header>
        <main>
          {/* Boundary for the code-split routes. */}
          <Suspense fallback={<div className='min-h-screen' />}>
            <Outlet />
          </Suspense>
        </main>
        <Footer />
      </div>
    </LanguageProvider>
  )
}

export default Layout
