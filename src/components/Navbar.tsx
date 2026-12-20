import { Link } from 'react-router'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import NavbarSections from './sections/NavbarSections'
import LanguageSelector from './ui/LanguageSelector'
import useLanguage from '../hooks/useLanguage'
import useLocalePath from '../hooks/useLocalePath'
import { LogoIcon } from '../assets/icons/index'

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false)
  const { translate } = useLanguage()
  const localePath = useLocalePath()

  useEffect(() => {
    let frame = 0

    // Coalesce scroll events into one state update per frame; the raw event
    // fires far more often than the pill/inline state can meaningfully change.
    const handleScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        setIsScrolled(window.scrollY > 50)
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <nav
      aria-label={translate('navbar.portfolio')}
      // inset-x-0 rather than w-screen: w-screen ignores the scrollbar width and
      // pushes the page into horizontal overflow.
      className={`${isScrolled ? 'grid-cols-1' : 'bg-background/40 grid-cols-2 md:grid-cols-3'} fixed inset-x-0 z-20 grid min-h-20 items-center px-2 transition-all duration-500 ease-in-out md:px-10`}
    >
      <div className={`${isScrolled ? ' hidden ' : 'flex'} items-center`}>
        <LogoIcon className={'h-11 w-11'} />
        <Link to={localePath('/')}>
          <p className={'font-bold whitespace-nowrap'}>Gabriel Mayorga</p>
        </Link>
      </div>

      <div className={`items-center justify-center md:flex ${isScrolled ? 'flex' : 'hidden'}`}>
        {isScrolled ? (
          <motion.div
            key='pill'
            initial={{ scale: 0.92 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring' }}
          >
            <NavbarSections pill={true} />
          </motion.div>
        ) : (
          <motion.div
            key='inline'
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring' }}
          >
            <NavbarSections pill={false} />
          </motion.div>
        )}
      </div>

      <div className={`${isScrolled ? 'hidden' : 'flex'} items-center justify-self-end`}>
        <LanguageSelector />
      </div>
    </nav>
  )
}

export default Navbar
