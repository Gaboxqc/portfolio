import ProjectCard from '../cards/ProjectCard'
import AsyncCollection from '../ui/AsyncCollection'
import useLanguage from '../../hooks/useLanguage'
import getTranslation from '../../utils/getTranslation'
import levelLabel from '../../utils/levelLabel'
import projectSlug from '../../utils/projectSlug'
import useLocalePath from '../../hooks/useLocalePath'
import type { Project } from '../../types'

interface ProjectsContainerProps {
  projects?: Project[]
  loading?: boolean
  error?: string | null
}

function ProjectsContainer({
  projects = [],
  loading = false,
  error = null,
}: ProjectsContainerProps) {
  const { locale, translate } = useLanguage()
  const localePath = useLocalePath()

  return (
    <AsyncCollection items={projects} loading={loading} error={error} emptyKey='state.no-projects'>
      {(project) => {
        const translation = getTranslation(project.translations, locale)
        return (
          <ProjectCard
            title={translation.title}
            description={translation.description ?? ''}
            year={project.year}
            isMain={project.is_main}
            difficulty={project.difficulty_level?.name ?? ''}
            difficultyLabel={levelLabel(translate, project.difficulty_level?.name ?? '')}
            type={project.project_type?.name ?? ''}
            tags={project.tags}
            image={project.image_url}
            gitUrl={project.git_url}
            projectUrl={project.deploy_url}
            detailsUrl={localePath(`/projects/${projectSlug(project.translations)}`)}
          />
        )
      }}
    </AsyncCollection>
  )
}

export default ProjectsContainer
