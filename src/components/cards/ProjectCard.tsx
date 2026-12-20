import { Link } from 'react-router'
import { getDifficultyStyle } from '../../utils/difficultyLevelStyles'
import useLanguage from '../../hooks/useLanguage'
import type { Tag } from '../../types'

interface ProjectCardProps {
  title: string
  description: string
  year: number
  isMain: boolean
  difficulty: string
  difficultyLabel: string
  type: string
  tags?: Tag[]
  image: string | null
  gitUrl?: string | null
  projectUrl?: string | null
  /** The project's own page on this site. */
  detailsUrl?: string
}

const ProjectCard = ({
  title,
  description,
  year,
  isMain,
  difficulty,
  difficultyLabel,
  type,
  tags = [],
  image,
  gitUrl,
  projectUrl,
  detailsUrl,
}: ProjectCardProps) => {
  const { translate } = useLanguage()

  return (
    <article className='flex h-full flex-col overflow-hidden rounded-[18px] border border-primary/35 bg-card transition-colors hover:border-accent/60'>
      <div className='aspect-video overflow-hidden bg-black'>
        {image && (
          <img
            src={image}
            alt={title}
            loading='lazy'
            decoding='async'
            className='h-full w-full object-cover object-top'
          />
        )}
      </div>
      <div className='flex flex-1 flex-col gap-3 p-5'>
        <div className='flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground'>
          <span>{year}</span>
          {isMain && (
            <span className='bg-brand rounded-[10px] px-2.25 py-0.75 text-xs text-white'>
              {translate('project-section.featured')}
            </span>
          )}
          {difficulty && (
            <span
              className={`rounded-[10px] border px-2.25 py-0.75 text-xs ${getDifficultyStyle(difficulty)}`}
            >
              {difficultyLabel}
            </span>
          )}
          {type && (
            <span className='rounded-[10px] border border-blue-400 px-2.25 py-0.75 text-xs text-blue-400'>
              {type}
            </span>
          )}
        </div>
        <h2 className='text-[22px] leading-[1.2] font-medium'>
          {detailsUrl ? (
            <Link to={detailsUrl} className='transition-colors hover:text-accent'>
              {title}
            </Link>
          ) : (
            title
          )}
        </h2>
        {description && <p className='text-[15px] text-body'>{description}</p>}
        {tags.length > 0 && (
          <ul className='flex flex-wrap gap-1.5'>
            {tags.map((tag) => (
              <li
                key={tag.id}
                className='rounded-[10px] border border-border-strong bg-primary/10 px-2.5 py-1 text-[13px] text-body'
              >
                {tag.name}
              </li>
            ))}
          </ul>
        )}
        {(projectUrl || gitUrl) && (
          <div className='mt-auto flex flex-wrap gap-5 pt-1.5'>
            {projectUrl && (
              <a
                href={projectUrl}
                target='_blank'
                rel='noopener noreferrer'
                className='project-link'
              >
                {translate('projects.open-app')}
              </a>
            )}
            {gitUrl && (
              <a href={gitUrl} target='_blank' rel='noopener noreferrer' className='project-link'>
                {translate('projects.read-code')}
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}

export default ProjectCard
