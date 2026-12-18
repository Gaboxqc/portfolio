import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router'

import useAdminAuth from '../../hooks/useAdminAuth'
import { LogoIcon } from '../../assets/icons/index'

/**
 * Sections named the way the public site names them. Courses and
 * certifications share "Learning", as they do on the site, so that tab stays
 * active on either route.
 */
const SECTIONS = [
  { label: 'Overview', to: '/admin', match: (path: string) => path === '/admin' },
  {
    label: 'Projects',
    to: '/admin/projects',
    match: (path: string) => path.startsWith('/admin/projects'),
  },
  {
    label: 'Learning',
    to: '/admin/courses',
    match: (path: string) =>
      path.startsWith('/admin/courses') || path.startsWith('/admin/certifications'),
  },
  {
    label: 'Tags and lists',
    // Phones get the short name so all four tabs fit without scrolling.
    shortLabel: 'Tags',
    to: '/admin/lookups',
    match: (path: string) => path.startsWith('/admin/lookups'),
  },
]

const AdminLayout = () => {
  const { logOut } = useAdminAuth()
  const { pathname } = useLocation()
  const [signingOut, setSigningOut] = useState(false)

  const handleLogOut = async () => {
    setSigningOut(true)
    try {
      await logOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className='min-h-screen'>
      <header className='sticky top-0 z-20 border-b border-primary/12 bg-background/80 backdrop-blur-md'>
        <div className='mx-auto flex max-w-310 flex-wrap items-center gap-4 px-4 py-3 sm:px-6'>
          <Link
            to='/admin'
            className='flex items-center gap-2.5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
          >
            <LogoIcon className='h-8 w-8' />
            <span>Admin</span>
          </Link>

          <nav
            aria-label='Admin sections'
            className='order-3 grid w-full grid-cols-4 gap-0.5 rounded-full border border-primary/16 bg-card/60 p-1 md:order-none md:mx-auto md:flex md:w-auto'
          >
            {SECTIONS.map((section) => {
              const active = section.match(pathname)
              return (
                <Link
                  key={section.to}
                  to={section.to}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-full px-2 py-2 text-center text-sm font-medium whitespace-nowrap transition-colors md:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    active ? 'bg-brand text-white' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {section.shortLabel ? (
                    <>
                      <span className='md:hidden'>{section.shortLabel}</span>
                      <span className='hidden md:inline'>{section.label}</span>
                    </>
                  ) : (
                    section.label
                  )}
                </Link>
              )
            })}
          </nav>

          <div className='ml-auto flex items-center gap-1.5 md:ml-0'>
            <Link
              to='/'
              className='rounded-lg px-3 py-2 text-sm text-body hover:bg-primary/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
            >
              View site
            </Link>
            <button
              type='button'
              onClick={handleLogOut}
              disabled={signingOut}
              className='cursor-pointer rounded-lg border border-primary/28 bg-primary/10 px-3 py-2 text-sm hover:bg-primary/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50'
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      </header>

      <main className='mx-auto max-w-310 px-4 py-10 sm:px-6'>
        <Outlet />
      </main>
    </div>
  )
}

export default AdminLayout
