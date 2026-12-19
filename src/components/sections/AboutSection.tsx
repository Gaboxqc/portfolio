import { useEffect, useRef, useState, type ReactNode } from 'react'
import useLanguage from '../../hooks/useLanguage'

const icon = (paths: ReactNode) => (
  <svg
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth={1.7}
    strokeLinecap='round'
    strokeLinejoin='round'
    className='h-6 w-6'
  >
    {paths}
  </svg>
)

// Chips are either literal names (file names, products) or translation keys
// under how.chips.
const steps = [
  {
    key: 'plan',
    icon: icon(
      <>
        <path d='M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z' />
        <path d='M14 3v5h5M9 13h6M9 17h4' />
      </>,
    ),
    chips: ['requirements.md', 'design.md', 'tasks.md'],
  },
  {
    key: 'slice',
    icon: icon(
      <>
        <path d='M12 3 3 8l9 5 9-5-9-5z' />
        <path d='m3 13 9 5 9-5' />
      </>,
    ),
    chips: ['how.chips.database', 'API', 'how.chips.screen', 'how.chips.tests'],
  },
  {
    key: 'cheap',
    icon: icon(<path d='M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.5 13 3 3 0 0 0 6 19z' />),
    chips: ['Vercel', 'Render', 'Neon', 'how.chips.free'],
  },
  {
    key: 'ai',
    icon: icon(
      <>
        <path d='M12 3l1.8 4.6L18 9l-4.2 1.4L12 15l-1.8-4.6L6 9l4.2-1.4z' />
        <path d='M5 16l.9 2.1L8 19l-2.1.9L5 22l-.9-2.1L2 19l2.1-.9z' />
      </>,
    ),
    chips: ['how.chips.review', 'how.chips.merge'],
  },
] as const

const stack = [
  { key: 'frontend', items: ['React', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'Vite'] },
  { key: 'backend', items: ['Python', 'FastAPI', 'SQLModel', 'PostgreSQL', 'Alembic'] },
  { key: 'ops', items: ['Vitest', 'pytest', 'GitHub Actions', 'Docker', 'Vercel', 'Render'] },
] as const

function AboutSection() {
  const { translate } = useLanguage()
  const [activeIndex, setActiveIndex] = useState(0)
  const rowRefs = useRef<(HTMLLIElement | null)[]>([])

  // The row whose centre is nearest the middle of the viewport is highlighted.
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const middle = window.innerHeight / 2
      let best = 0
      let bestDistance = Infinity
      rowRefs.current.forEach((el, index) => {
        if (!el) return
        const box = el.getBoundingClientRect()
        const distance = Math.abs(box.top + box.height / 2 - middle)
        if (distance < bestDistance) {
          bestDistance = distance
          best = index
        }
      })
      setActiveIndex(best)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const chipLabel = (chip: string) => (chip.startsWith('how.') ? translate(chip) : chip)

  return (
    <section id={'how'} className='py-14 md:py-20'>
      <div className='container mx-auto px-6'>
        <div className='mb-10 grid items-end gap-x-14 gap-y-5 md:grid-cols-[5fr_7fr]'>
          <h2 className='text-heading text-[clamp(36px,4.4vw,52px)] leading-[1.1] font-medium'>
            {translate('how.title')}
          </h2>
          <p className='max-w-[34em] text-body'>{translate('how.lead')}</p>
        </div>

        <ol className='flex flex-col gap-1.5'>
          {steps.map((step, index) => {
            const active = index === activeIndex
            return (
              <li
                key={step.key}
                ref={(el) => {
                  rowRefs.current[index] = el
                }}
                className={`relative grid grid-cols-[48px_minmax(0,1fr)] items-center gap-x-5 gap-y-3 rounded-[20px] border px-4 py-5 transition-colors duration-500 motion-reduce:transition-none md:grid-cols-[56px_minmax(0,4fr)_minmax(0,7fr)] md:gap-x-7 md:px-7 md:py-6.5 ${
                  active
                    ? 'border-border bg-linear-to-r from-[#5468ff]/7 via-card/35 to-transparent'
                    : 'border-transparent after:absolute after:inset-x-7 after:-bottom-[4px] after:h-px after:bg-border last:after:hidden'
                }`}
              >
                <span
                  aria-hidden='true'
                  className={`grid h-12 w-12 place-items-center rounded-2xl border transition-all duration-500 motion-reduce:transition-none md:h-14 md:w-14 ${
                    active
                      ? 'bg-brand border-transparent text-white shadow-[0_6px_18px_-10px_rgba(46,190,245,0.6)]'
                      : 'border-border bg-primary/8 text-muted-foreground'
                  }`}
                >
                  {step.icon}
                </span>
                <h3
                  className={`text-[clamp(22px,2.6vw,32px)] leading-[1.15] font-medium transition-colors duration-500 motion-reduce:transition-none ${
                    active ? 'text-foreground' : 'text-[#6d7da3]'
                  }`}
                >
                  {translate(`how.${step.key}-title`)}
                </h3>
                <div className='col-span-full md:col-span-1'>
                  <p
                    className={`transition-colors duration-500 motion-reduce:transition-none ${
                      active ? 'text-body' : 'text-muted-foreground'
                    }`}
                  >
                    {translate(`how.${step.key}`)}
                  </p>
                  <ul className='mt-3 flex flex-wrap gap-1.5'>
                    {step.chips.map((chip) => (
                      <li
                        key={chip}
                        className={`rounded-lg border px-2.5 py-0.5 text-[13px] transition-colors duration-500 motion-reduce:transition-none ${
                          active
                            ? 'border-border-strong text-[#c7d3ee]'
                            : 'border-border text-muted-foreground'
                        }`}
                      >
                        {chipLabel(chip)}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            )
          })}
        </ol>

        <div className='mt-12 rounded-[20px] border border-border bg-card/40 p-6 md:p-7'>
          <h3 className='mb-5 text-lg font-medium'>{translate('how.stack')}</h3>
          <div className='grid gap-6 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border'>
            {stack.map(({ key, items }) => (
              <div key={key} className='md:px-7 md:first:pl-0 md:last:pr-0'>
                <h4 className='mb-3 text-sm text-muted-foreground'>{translate(`how.${key}`)}</h4>
                <ul className='flex flex-wrap gap-1.5'>
                  {items.map((item) => (
                    <li
                      key={item}
                      className='rounded-lg border border-border-strong bg-primary/8 px-2.5 py-1 text-[13px] text-[#c7d3ee]'
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default AboutSection
