import { useMemo, useState } from 'react'
import { SearchIcon } from '../assets/icons/index'
import PageHeader from '../components/ui/PageHeader'
import ResultsBar from '../components/ui/ResultsBar'
import FilterGroup from '../components/ui/FilterGroup'
import ProjectsContainer from '../components/containers/ProjectsContainer'
import useLanguage from '../hooks/useLanguage'
import useFilters from '../hooks/useFilters'
import useProjects from '../hooks/useProjects'
import useToggleArray from '../hooks/useToggleArray'
import useDocumentMeta from '../hooks/useDocumentMeta'
import levelLabel from '../utils/levelLabel'

const ProjectsPage = () => {
  const { translate } = useLanguage()

  useDocumentMeta({
    title: translate('project-section.title'),
    description: translate('project-section.description'),
    path: '/projects',
  })

  // Hyphenated to match the API's route prefixes.
  const { options: difficultyLevels } = useFilters('difficulty-levels')
  const { options: tags } = useFilters('tags')
  // Every project, unfiltered: only offer the levels and technologies that at
  // least one project uses, since the tag list is shared with the courses.
  const { projects: allProjects } = useProjects()

  const [search, setSearch] = useState('')
  const [selectedDifficulties, toggleDifficulty, clearDifficulties] = useToggleArray()
  const [selectedTags, toggleTag, clearTags] = useToggleArray()

  const { projects, loading, error } = useProjects({
    difficultyIds: selectedDifficulties,
    tagIds: selectedTags,
    search,
  })

  const usedLevels = useMemo(() => {
    const ids = new Set(allProjects.map((p) => p.difficulty_level?.id))
    return difficultyLevels.filter((level) => ids.has(level.id))
  }, [allProjects, difficultyLevels])

  const usedTags = useMemo(() => {
    const ids = new Set(allProjects.flatMap((p) => p.tags.map((t) => t.id)))
    return tags.filter((tag) => ids.has(tag.id))
  }, [allProjects, tags])

  // Newest first; featured projects lead within the same year.
  const sorted = useMemo(
    () => [...projects].sort((a, b) => b.year - a.year || Number(b.is_main) - Number(a.is_main)),
    [projects],
  )

  const hasActiveFilters =
    selectedDifficulties.length > 0 || selectedTags.length > 0 || search.trim().length > 0

  const clearFilters = () => {
    clearDifficulties()
    clearTags()
    setSearch('')
  }

  const foundText =
    sorted.length === 1
      ? translate('project-section.found-one')
      : translate('project-section.found').replace('{n}', String(sorted.length))

  return (
    <div className='container mx-auto flex flex-col gap-10 px-6 pt-32 pb-28'>
      <PageHeader
        backLabel={translate('project-section.back')}
        title={translate('project-section.title')}
        description={translate('project-section.description')}
      />

      <section className='flex flex-col gap-3.5'>
        <label className='mb-2 flex h-13 items-center gap-2.5 rounded-[14px] border border-border-strong bg-background px-3.5 text-muted-foreground focus-within:border-accent'>
          <SearchIcon className='h-5 w-5 flex-none' />
          <input
            type='search'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className='h-full w-full bg-transparent text-foreground outline-0'
            placeholder={translate('project-section.search')}
            // A placeholder is not an accessible name: it disappears on input
            // and is not reliably announced.
            aria-label={translate('project-section.search')}
          />
        </label>

        <FilterGroup
          label={translate('project-section.difficulty_filter')}
          items={usedLevels}
          selected={selectedDifficulties}
          onToggle={toggleDifficulty}
          formatLabel={(item) => levelLabel(translate, item.name)}
        />
        <FilterGroup
          label={translate('project-section.tag_filter')}
          items={usedTags}
          selected={selectedTags}
          onToggle={toggleTag}
        />

        {hasActiveFilters && (
          <div className='mt-2'>
            <ResultsBar
              text={foundText}
              clearLabel={translate('project-section.clear')}
              onClear={clearFilters}
            />
          </div>
        )}
      </section>

      <section className='grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3'>
        <ProjectsContainer projects={sorted} loading={loading} error={error} />
      </section>
    </div>
  )
}

export default ProjectsPage
