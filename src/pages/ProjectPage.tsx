import { Link, useParams } from 'react-router'
import PageHeader from '../components/ui/PageHeader'
import NotFoundPage from './NotFoundPage'
import useLanguage from '../hooks/useLanguage'
import useProjects from '../hooks/useProjects'
import useDocumentMeta from '../hooks/useDocumentMeta'
import useLocalePath from '../hooks/useLocalePath'
import getTranslation from '../utils/getTranslation'
import levelLabel from '../utils/levelLabel'
import metaDescription from '../utils/metaDescription'
import projectSlug from '../utils/projectSlug'
import { getDifficultyStyle } from '../utils/difficultyLevelStyles'
import type { Project } from '../types'

/** Same order as the Projects page: newest first, featured first within a year. */
const byYear = (a: Project, b: Project) => b.year - a.year || Number(b.is_main) - Number(a.is_main)

/**
 * One page per project, at /projects/<slug>. It reads the same full project
 * list as the Projects page, so the data is already cached when coming from
 * there, and the pre-renderer fills it in the same way.
 */
const ProjectPage = () => {
  const { slug = '' } = useParams()
  const { translate, locale } = useLanguage()
  const { projects, loading, error } = useProjects()
  const localePath = useLocalePath()

  const project = projects.find((p) => projectSlug(p.translations) === slug)
  const translation = getTranslation(project?.translations, locale)

  useDocumentMeta({
    title: project ? translation.title : translate('project-section.title'),
    description: project
      ? metaDescription(translation.description ?? '')
      : translate('project-section.description'),
    path: `/projects/${slug}`,
  })

  if (loading) {
    return (
      <div className='container mx-auto px-6 pt-32 pb-28'>
        <div className='h-[60vh] w-full animate-pulse rounded-[18px] bg-muted-foreground/10' />
      </div>
    )
  }

  if (error) {
    return (
      <p role='alert' className='container mx-auto px-6 pt-40 pb-28 text-center text-red-500'>
        {translate('state.error')}
      </p>
    )
  }

  if (!project) return <NotFoundPage />

  const others = projects.filter((p) => p.id !== project.id).sort(byYear)
  const difficulty = project.difficulty_level?.name ?? ''

  return (
    <article className='container mx-auto flex flex-col gap-10 px-6 pt-32 pb-28'>
      <PageHeader
        backLabel={translate('project-page.back')}
        fallbackTo={localePath('/projects')}
        title={translation.title}
        description={translation.description ?? ''}
      />

      <div className='flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground'>
        <span>{project.year}</span>
        {project.is_main && (
          <span className='bg-brand rounded-[10px] px-2.25 py-0.75 text-xs text-white'>
            {translate('project-section.featured')}
          </span>
        )}
        {difficulty && (
          <span
            className={`rounded-[10px] border px-2.25 py-0.75 text-xs ${getDifficultyStyle(difficulty)}`}
          >
            {levelLabel(translate, difficulty)}
          </span>
        )}
        {project.project_type?.name && (
          <span className='rounded-[10px] border border-blue-400 px-2.25 py-0.75 text-xs text-blue-400'>
            {project.project_type.name}
          </span>
        )}
      </div>

      {(project.deploy_url || project.git_url) && (
        <div className='flex flex-wrap gap-5'>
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
      )}

      {project.image_url && (
        <div className='overflow-hidden rounded-[18px] border border-primary/35 bg-black'>
          <img
            src={project.image_url}
            alt={translation.title}
            decoding='async'
            className='w-full object-cover object-top'
          />
        </div>
      )}

      {project.tags.length > 0 && (
        <section className='flex flex-col gap-3.5'>
          <h2 className='text-2xl font-medium'>{translate('project-page.built-with')}</h2>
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
        </section>
      )}

      {others.length > 0 && (
        <nav aria-labelledby='more-projects' className='flex flex-col gap-3.5'>
          <h2 id='more-projects' className='text-2xl font-medium'>
            {translate('project-page.more')}
          </h2>
          <ul className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
            {others.map((other) => {
              const otherTranslation = getTranslation(other.translations, locale)
              return (
                <li key={other.id}>
                  <Link
                    to={localePath(`/projects/${projectSlug(other.translations)}`)}
                    className='flex h-full flex-col gap-1 rounded-[14px] border border-border-strong bg-card px-4 py-3 transition-colors hover:border-accent/60'
                  >
                    <span className='font-medium'>{otherTranslation.title}</span>
                    <span className='text-[13px] text-muted-foreground'>{other.year}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </article>
  )
}

export default ProjectPage
