import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import useLanguage from '../../hooks/useLanguage'
import useProjects from '../../hooks/useProjects'
import getTranslation from '../../utils/getTranslation'
import projectSlug from '../../utils/projectSlug'
import useLocalePath from '../../hooks/useLocalePath'
import type { Project } from '../../types'

interface ShotProps {
  project: Project
  title: string
}

const Shot = ({ project, title }: ShotProps) =>
  project.image_url ? (
    <img
      src={project.image_url}
      alt={title}
      loading='lazy'
      decoding='async'
      className='w-full rounded-2xl border border-primary/40 bg-black shadow-[0_30px_60px_-30px_rgba(0,212,255,0.35)]'
    />
  ) : null

// Sizes shared by the rail, the items and the sticky stage, in units of the
// grid's width (cqw). The stage column is 7/12 of what the 32px rail and the
// two 56px gaps leave, and the screenshot box is 16:11.
const stageVars = {
  '--stage-h': 'calc((100cqw - 144px) * 7 / 12 * 11 / 16)',
  '--end-item': 'max(46vh, var(--stage-h))',
} as CSSProperties

export default function FeaturedProjectsSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const itemRefs = useRef<(HTMLElement | null)[]>([])
  const { translate, locale } = useLanguage()
  const localePath = useLocalePath()
  const { projects, loading, error } = useProjects({ isMain: true })

  // The active item is the one whose centre is nearest the viewport's centre,
  // so the screenshot changes when the next project's text reaches the middle
  // rather than when its (taller) box first touches it.
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const middle = window.innerHeight / 2
      let best = -1
      let bestDistance = Infinity
      itemRefs.current.forEach((el, index) => {
        if (!el) return
        const box = el.getBoundingClientRect()
        const distance = Math.abs(box.top + box.height / 2 - middle)
        if (distance < bestDistance) {
          bestDistance = distance
          best = index
        }
      })
      if (best !== -1) setActiveIndex(best)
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
  }, [projects])

  const stepPct = projects.length > 0 ? 100 / projects.length : 0

  return (
    <section id='work' className='py-14 md:py-20'>
      <div className='container mx-auto px-6'>
        <div className='mb-8 grid items-end lg:mb-12 gap-x-12 gap-y-5 md:grid-cols-2'>
          <h2 className='text-heading text-[clamp(36px,4.4vw,52px)] leading-[1.1] font-medium'>
            {translate('projects.title')}
          </h2>
          <p className='max-w-[34em] text-body'>{translate('projects.lead')}</p>
        </div>

        {loading && (
          <div className='flex flex-col gap-8 py-16'>
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className='h-40 w-full animate-pulse rounded-xl bg-muted-foreground/10'
              />
            ))}
          </div>
        )}

        {error && (
          <p role='alert' className='p-10 text-center text-red-400'>
            {translate('state.error')}
          </p>
        )}

        {!loading && !error && (
          <div
            className='@container grid gap-0 lg:grid-cols-[32px_minmax(0,5fr)_minmax(0,7fr)] lg:gap-14'
            style={stageVars}
          >
            <div aria-hidden='true' className='hidden lg:block'>
              <div className='sticky top-[calc(50vh-6rem)] mt-[calc(var(--end-item)/2-6rem)] h-48 w-1 rounded bg-[#2a3550]'>
                <div
                  className='absolute left-0 w-full rounded bg-accent shadow-[0_0_15px_var(--accent)] transition-all duration-500'
                  style={{ height: `${stepPct}%`, top: `${activeIndex * stepPct}%` }}
                />
              </div>
            </div>

            <div>
              {projects.map((project, index) => {
                const { title, description } = getTranslation(project.translations, locale)
                const active = index === activeIndex
                return (
                  <article
                    key={project.id}
                    ref={(el) => {
                      itemRefs.current[index] = el
                    }}
                    className={`grid content-center border-t border-border py-10 transition duration-500 first:border-t-0 lg:min-h-[62vh] lg:first:min-h-[var(--end-item)] lg:last:min-h-[var(--end-item)] lg:grid-cols-[92px_minmax(0,1fr)] lg:border-t-0 lg:py-0 ${
                      active ? 'lg:opacity-100' : 'lg:scale-[0.98] lg:opacity-[0.14]'
                    }`}
                  >
                    <span
                      className={`mb-2.5 text-[34px] leading-none font-bold text-accent transition-colors duration-500 lg:mb-0 lg:text-[56px] ${
                        active ? '' : 'lg:text-muted-foreground'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className='flex flex-col gap-3.5'>
                      <span className='text-sm text-accent'>{project.year}</span>
                      <h3 className='text-[clamp(28px,3vw,38px)] leading-[1.1] font-medium'>
                        {title}
                      </h3>
                      {description && <p className='text-body'>{description}</p>}
                      {project.tags.length > 0 && (
                        <ul className='flex flex-wrap gap-1.5'>
                          {project.tags.map((tag) => (
                            <li
                              key={tag.id}
                              className='rounded-[10px] border border-border-strong bg-primary/10 px-2.5 py-1 text-[13px] text-body'
                            >
                              {tag.name}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className='mt-1 flex flex-wrap gap-5'>
                        <Link
                          to={localePath(`/projects/${projectSlug(project.translations)}`)}
                          className='project-link'
                        >
                          {translate('project-page.details')}
                        </Link>
                        {project.deploy_url && (
                          <a
                            href={project.deploy_url}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='project-link'
                          >
                            {translate('projects.open-app')}
                          </a>
                        )}
                        {project.git_url && (
                          <a
                            href={project.git_url}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='project-link'
                          >
                            {translate('projects.read-code')}
                          </a>
                        )}
                      </div>
                      <div className='mt-3.5 lg:hidden'>
                        <Shot project={project} title={title} />
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* The stage sticks with its centre on the viewport's centre, and
                starts and ends level with the first and last project. */}
            <div aria-hidden='true' className='hidden lg:block'>
              <div className='sticky top-[calc(50vh-var(--stage-h)/2)] mt-[calc((var(--end-item)-var(--stage-h))/2)] h-(--stage-h) w-full'>
                {projects.map((project, index) => (
                  <div
                    key={project.id}
                    className={`absolute inset-0 flex items-center transition-opacity duration-500 ${
                      index === activeIndex ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    <Shot
                      project={project}
                      title={getTranslation(project.translations, locale).title}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className='mt-10 flex justify-center lg:mt-0'>
          <Link
            to={localePath('/projects')}
            className='inline-flex min-h-13 items-center justify-center rounded-xl border border-white/14 bg-white/3 px-7 font-medium transition hover:border-white/28 hover:bg-white/7'
          >
            {translate('projects.all-projects')}
          </Link>
        </div>
      </div>
    </section>
  )
}
