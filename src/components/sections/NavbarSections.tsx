import { useRef, useEffect, useState, type MouseEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { motion } from 'framer-motion'
import useLanguage from '../../hooks/useLanguage'
import useLocalePath from '../../hooks/useLocalePath'
import { splitLocale } from '../../i18n/paths'

interface NavbarSectionsProps {
  pill?: boolean
}

// Each tab points at a section of the home page. Projects and Learning also
// stay active on their own pages, so the indicator always shows where you are.
const links = [
  { key: 'home', section: 'top', page: '/' },
  { key: 'projects', section: 'work', page: '/projects' },
  { key: 'how', section: 'how', page: null },
  { key: 'learning', section: 'learning', page: '/courses' },
  { key: 'contact', section: 'contact', page: null },
] as const

type SectionKey = (typeof links)[number]['key']

/** The last home section whose top has passed 40% of the viewport. */
const useActiveSection = (enabled: boolean): SectionKey => {
  const [active, setActive] = useState<SectionKey>('home')

  useEffect(() => {
    if (!enabled) return
    let frame = 0
    const measure = () => {
      frame = 0
      const line = window.innerHeight * 0.4
      let current: SectionKey = 'home'
      for (const link of links) {
        const el = document.getElementById(link.section)
        if (el && el.getBoundingClientRect().top <= line) current = link.key
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [enabled])

  return active
}

const NavbarSections = ({ pill = false }: NavbarSectionsProps) => {
  const { translate, locale } = useLanguage()
  // Compared against the root paths below, whatever the language prefix.
  const { path: pathname } = splitLocale(useLocation().pathname)
  const localePath = useLocalePath()
  const navRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState({ left: 0, width: 0 })
  const [hasMeasured, setHasMeasured] = useState(false)

  const onHome = pathname === '/'
  const spied = useActiveSection(onHome)
  const active: SectionKey | null = onHome
    ? spied
    : (links.find((link) => link.page === pathname)?.key ?? null)

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const measure = () => {
      const activeEl = nav.querySelector<HTMLElement>('[aria-current="true"]')
      if (!activeEl) {
        setHasMeasured(false)
        return
      }
      setIndicator({ left: activeEl.offsetLeft, width: activeEl.offsetWidth })
      setHasMeasured(true)
    }
    measure()
    // Tab widths change when the webfont arrives or the viewport resizes.
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    return () => observer.disconnect()
  }, [active, locale])

  // On the home page, scroll in place instead of routing, so clicking the
  // tab of the section you are already in still works. On /projects or
  // /courses, the tab for that page scrolls it back to the top.
  const handleClick = (
    event: MouseEvent<HTMLAnchorElement>,
    section: string,
    page: string | null,
  ) => {
    if (!onHome) {
      if (page !== pathname) return
      event.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    event.preventDefault()
    if (section === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div
      ref={navRef}
      className={`relative flex h-12 items-center justify-center rounded-full ${
        pill ? 'border bg-card/60 shadow-lg shadow-black/50 backdrop-blur-md' : ''
      }`}
    >
      <motion.div
        aria-hidden='true'
        className='bg-brand absolute inset-y-0 rounded-full'
        initial={false}
        animate={{ ...indicator, opacity: hasMeasured ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      />
      {links.map((link) => {
        const isActive = active === link.key
        return (
          <Link
            key={link.key}
            to={localePath(link.section === 'top' ? '/' : `/#${link.section}`)}
            onClick={(event) => handleClick(event, link.section, link.page)}
            aria-current={isActive ? 'true' : undefined}
            className={`relative px-2 py-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-300 min-[420px]:px-3 min-[420px]:text-sm md:px-4 md:text-base ${
              isActive ? 'text-white' : 'text-muted-foreground hover:text-foreground'
            } ${link.key === 'home' && pill ? 'max-[480px]:hidden' : ''}`}
          >
            {translate(`navbar.${link.key}`)}
          </Link>
        )
      })}
    </div>
  )
}

export default NavbarSections
