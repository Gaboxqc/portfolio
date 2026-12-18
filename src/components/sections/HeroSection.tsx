import type { MouseEvent, ReactNode } from 'react'
import useLanguage from '../../hooks/useLanguage'
import { GithubIcon, LinkedInIcon, MailIcon } from '../../assets/icons/index'
import statpitchShot from '../../assets/hero/statpitch.webp'
import gameradarShot from '../../assets/hero/gameradar.webp'
import vendorShot from '../../assets/hero/vendor-mobile.webp'

const CV_URL = 'https://assets.gabrielmayorga.dev/portfolio/curriculum.pdf'

const socials = [
  { label: 'GitHub', href: 'https://github.com/Gaboxqc', icon: GithubIcon },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/gabriel-mayorga-b36611231',
    icon: LinkedInIcon,
  },
] as const

interface TileProps {
  className: string
  href: string
  label: string
  children: ReactNode
}

// One product in the collage: the whole tile links to the live app.
const Tile = ({ className, href, label, children }: TileProps) => (
  <a
    href={href}
    target='_blank'
    rel='noopener noreferrer'
    aria-label={label}
    className={`hero-tile ${className}`}
  >
    {children}
    <span className='hero-tile-label' aria-hidden='true'>
      {label}
    </span>
  </a>
)

function HeroSection() {
  const { translate } = useLanguage()

  const scrollToWork = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section id={'top'} className='hero-bg flex min-h-[min(100vh,860px)] items-center'>
      <div className='container mx-auto grid w-full items-center gap-14 px-6 pt-28 pb-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]'>
        <div className='flex flex-col gap-7'>
          <h1 className='text-heading text-[clamp(40px,4.8vw,64px)] leading-[1.08] font-medium text-balance'>
            {translate('hero.title')}
          </h1>
          <p className='max-w-[34em] text-lg text-body md:text-[19px]'>{translate('hero.body')}</p>

          <div className='flex flex-wrap gap-3'>
            <a
              href='#work'
              onClick={scrollToWork}
              className='bg-brand inline-flex min-h-13 items-center justify-center rounded-xl px-7 font-semibold text-white transition hover:-translate-y-px hover:shadow-[0_14px_34px_-10px_rgba(46,190,245,0.85)]'
            >
              {translate('hero.see-work')}
            </a>
            <a
              href={CV_URL}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex min-h-13 items-center justify-center rounded-xl border border-white/14 bg-white/3 px-7 font-medium text-foreground transition hover:border-white/28 hover:bg-white/7'
            >
              {translate('hero.view-cv')}
            </a>
          </div>

          <div className='flex flex-wrap gap-2.5'>
            {socials.map(({ label, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target='_blank'
                rel='noopener noreferrer'
                className='social-link'
              >
                <Icon className='h-5 w-5' />
                {label}
              </a>
            ))}
            <a href='mailto:gabrielmayorgate@gmail.com' className='social-link'>
              <MailIcon className='h-5 w-5' />
              {translate('hero.email')}
            </a>
          </div>
        </div>

        <div className='hero-collage' role='group' aria-label={translate('hero.products')}>
          <Tile className='hero-tile-statpitch' href='/statpitch' label='StatPitch'>
            <img src={statpitchShot} alt='' width={1100} height={687} />
          </Tile>
          <Tile className='hero-tile-gameradar' href='/gameradar' label='GameRadar'>
            <img src={gameradarShot} alt='' width={1100} height={687} />
          </Tile>
          <Tile className='hero-tile-vendor' href='/vendor' label='Vendor'>
            <img src={vendorShot} alt='' width={360} height={779} />
          </Tile>
          <Tile
            className='hero-tile-api'
            href='https://api.gabrielmayorga.dev/docs'
            label={translate('hero.site')}
          >
            <pre className='hero-api'>
              <span className='text-muted-foreground'>GET /portfolio/projects</span>
              {'\n[{\n  '}
              <span className='text-accent'>"title"</span>:{' '}
              <span className='api-s'>"StatPitch"</span>
              {',\n  '}
              <span className='text-accent'>"year"</span>: <span className='api-n'>2026</span>
              {',\n  '}
              <span className='text-accent'>"translations"</span>: [
              <span className='api-s'>"en"</span>, <span className='api-s'>"es"</span>,{' '}
              <span className='api-s'>"de"</span>]{',\n  '}
              <span className='text-accent'>"tags"</span>: [<span className='api-s'>"React"</span>,{' '}
              <span className='api-s'>"FastAPI"</span>, …]{'\n}]'}
            </pre>
          </Tile>
        </div>
      </div>
    </section>
  )
}

export default HeroSection
