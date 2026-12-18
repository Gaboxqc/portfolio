import { useEffect, useState } from 'react'
import {
  ChatIcon,
  CopyIcon,
  GithubIcon,
  LinkedInIcon,
  LocationIcon,
  MailIcon,
  TimeIcon,
} from '../../assets/icons/index'
import useLanguage from '../../hooks/useLanguage'

const EMAIL = 'gabrielmayorgate@gmail.com'

function ContactSection() {
  const { translate } = useLanguage()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
    } catch {
      // Clipboard access can be denied; the address stays visible on the
      // right, so the visitor can still select it by hand.
    }
  }

  const rows = [
    { label: translate('contact.email'), value: EMAIL, href: `mailto:${EMAIL}`, icon: MailIcon },
    { label: 'Telegram', value: '@Gaboxqc', href: 'https://t.me/Gaboxqc', icon: ChatIcon },
    {
      label: 'LinkedIn',
      value: 'Gabriel Mayorga',
      href: 'https://linkedin.com/in/gabriel-mayorga-b36611231',
      icon: LinkedInIcon,
    },
    { label: 'GitHub', value: 'Gaboxqc', href: 'https://github.com/Gaboxqc', icon: GithubIcon },
  ]

  return (
    <section
      id={'contact'}
      className='bg-linear-to-b from-transparent via-primary/10 to-transparent pt-16 pb-20 md:pt-18 md:pb-22'
    >
      <div className='container mx-auto px-6'>
        <div className='contact-panel grid gap-8 rounded-[28px] border border-border-strong px-5 py-7 md:p-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12'>
          <div className='flex flex-col justify-center gap-5'>
            <p className='inline-flex w-fit items-center gap-2.5 rounded-full border border-[#3ee08f]/25 bg-[#3ee08f]/8 px-3.5 py-1.5 text-sm text-body'>
              <span aria-hidden='true' className='availability-dot' />
              {translate('contact.available')}
            </p>
            <h2 className='text-heading max-w-[16em] text-[clamp(36px,4.4vw,52px)] leading-[1.1] font-medium'>
              {translate('contact.title')}
            </h2>
            <p className='max-w-[32em] text-lg text-body'>{translate('contact.lead')}</p>
            <div className='flex flex-wrap gap-3'>
              <a
                href={`mailto:${EMAIL}`}
                className='bg-brand inline-flex min-h-13 items-center justify-center rounded-xl px-7 font-semibold text-white transition hover:-translate-y-px'
              >
                {translate('contact.send')}
              </a>
              <button
                type='button'
                onClick={copyAddress}
                className='inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/14 bg-white/3 px-7 font-medium text-foreground transition hover:border-white/28 hover:bg-white/7'
              >
                <CopyIcon className='h-4.5 w-4.5' />
                <span aria-live='polite'>
                  {translate(copied ? 'contact.copied' : 'contact.copy')}
                </span>
              </button>
            </div>
            <ul className='mt-1.5 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-muted-foreground'>
              <li className='flex items-center gap-2'>
                <LocationIcon className='h-4.5 w-4.5' />
                {translate('contact.location')}
              </li>
              <li className='flex items-center gap-2'>
                <TimeIcon className='h-4.5 w-4.5' />
                {translate('contact.hours')}
              </li>
            </ul>
          </div>

          <div className='flex flex-col justify-center gap-2.5'>
            {rows.map(({ label, value, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                {...(href.startsWith('http')
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
                className='flex items-center gap-4 rounded-2xl border border-white/8 bg-white/3 px-4 py-3.5 transition hover:translate-x-[3px] hover:border-white/20 hover:bg-white/7'
              >
                <span className='grid size-11 flex-none place-items-center rounded-xl border border-white/10 bg-white/6'>
                  <Icon className='h-5 w-5' />
                </span>
                <span className='flex min-w-0 flex-col'>
                  <span className='font-medium'>{label}</span>
                  <span className='truncate text-sm text-muted-foreground'>{value}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default ContactSection
