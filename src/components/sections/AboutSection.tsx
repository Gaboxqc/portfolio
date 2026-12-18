import useLanguage from '../../hooks/useLanguage'

const steps = ['plan', 'slice', 'cheap', 'ai'] as const

const stack = [
  { key: 'frontend', items: ['React', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'Vite'] },
  { key: 'backend', items: ['Python', 'FastAPI', 'SQLModel', 'PostgreSQL', 'Alembic'] },
  { key: 'ops', items: ['Vitest', 'pytest', 'GitHub Actions', 'Docker', 'Vercel', 'Render'] },
] as const

function AboutSection() {
  const { translate } = useLanguage()

  return (
    <section
      id={'how'}
      className='bg-linear-to-b from-transparent via-primary/7 to-transparent py-14 md:py-20'
    >
      <div className='container mx-auto px-6'>
        <div className='mb-9 grid items-end gap-x-12 gap-y-5 md:grid-cols-2'>
          <h2 className='text-heading text-[clamp(36px,4.4vw,52px)] leading-[1.1] font-medium'>
            {translate('how.title')}
          </h2>
          <p className='max-w-[34em] text-body'>{translate('how.lead')}</p>
        </div>

        <div className='grid gap-x-16 gap-y-11 md:grid-cols-2'>
          {steps.map((step) => (
            <div key={step} className='border-t border-border-strong pt-5.5'>
              <h3 className='mb-2.5 text-[22px] leading-[1.2] font-medium'>
                {translate(`how.${step}-title`)}
              </h3>
              <p className='text-body'>{translate(`how.${step}`)}</p>
            </div>
          ))}
        </div>

        <div className='mt-14 grid gap-8 md:grid-cols-3'>
          {stack.map(({ key, items }) => (
            <div key={key}>
              <h3 className='mb-3.5 text-lg font-medium'>{translate(`how.${key}`)}</h3>
              <ul className='flex flex-wrap gap-2'>
                {items.map((item) => (
                  <li
                    key={item}
                    className='rounded-xl border border-border-strong bg-primary/10 px-3.5 py-1.5 text-sm text-[#c7d3ee]'
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default AboutSection
