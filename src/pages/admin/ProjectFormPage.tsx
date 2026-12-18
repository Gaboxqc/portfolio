import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import ConfirmDialog from '../../components/admin/ConfirmDialog'
import { Checkbox, Field, Select, TextInput } from '../../components/admin/FormField'
import TagPicker from '../../components/admin/TagPicker'
import TranslationEditor from '../../components/admin/TranslationEditor'
import { useAdminDetail, useAdminList, useAdminMutations } from '../../hooks/admin/useAdminResource'
import { useLanguages, useLookupOptions } from '../../hooks/admin/useLookupOptions'
import useNoIndex from '../../hooks/useNoIndex'
import { errorMessage } from '../../services/adminApi'
import { ADMIN_PATHS, type ProjectWrite } from '../../services/admin/resources'
import { syncTranslations, type TranslationDraft } from '../../services/admin/translations'
import { adminLabel } from '../../utils/adminLabel'
import { translationDraftsFor } from '../../utils/translationDrafts'
import de from '../../locales/de.json'
import en from '../../locales/en.json'
import es from '../../locales/es.json'
import type { FilterOption, Language, Project } from '../../types'

const PATH = ADMIN_PATHS.projects

interface Draft {
  year: string
  isMain: boolean
  position: string
  projectTypeId: number | ''
  difficultyLevelId: number | ''
  imageUrl: string
  gitUrl: string
  deployUrl: string
  tagIds: number[]
}

/** Empty strings mean "no value", which the API expects as null rather than "". */
const orNull = (value: string) => (value.trim() === '' ? null : value.trim())

const draftFrom = (project: Project | undefined): Draft => ({
  year: String(project?.year ?? new Date().getFullYear()),
  isMain: project?.is_main ?? false,
  position: String(project?.position ?? 0),
  projectTypeId: project?.project_type?.id ?? '',
  difficultyLevelId: project?.difficulty_level?.id ?? '',
  imageUrl: project?.image_url ?? '',
  gitUrl: project?.git_url ?? '',
  deployUrl: project?.deploy_url ?? '',
  tagIds: project?.tags.map((tag) => tag.id) ?? [],
})

interface ProjectFormProps {
  project: Project | undefined
  languages: Language[]
  projectTypes: FilterOption[]
  difficultyLevels: FilterOption[]
  tags: FilterOption[]
  /** Featured projects in showcase order, to place this one among them. */
  lineup: Project[]
}

/** The public site's own link labels, so the preview reads exactly like the showcase. */
const LINK_LABELS: Record<string, { open: string; code: string }> = {
  en: { open: en.projects['open-app'], code: en.projects['read-code'] },
  es: { open: es.projects['open-app'], code: es.projects['read-code'] },
  de: { open: de.projects['open-app'], code: de.projects['read-code'] },
}

const SECTION = 'flex flex-col gap-5 border-t border-primary/14 pt-7'

/**
 * The form itself, mounted only once its data has arrived.
 *
 * Taking the record as a prop lets both state slices be seeded in `useState`
 * initialisers. Populating them from an effect instead would mean rendering once
 * with empty values and immediately setting state — the cascading-render pattern
 * that `react-hooks/set-state-in-effect` exists to catch.
 */
const ProjectForm = ({
  project,
  languages,
  projectTypes,
  difficultyLevels,
  tags,
  lineup,
}: ProjectFormProps) => {
  const navigate = useNavigate()
  const isNew = project === undefined
  const { create, update, remove } = useAdminMutations<Project, ProjectWrite>(PATH)

  const [initialDraft] = useState<Draft>(() => draftFrom(project))
  const [initialTranslations] = useState<TranslationDraft[]>(() =>
    translationDraftsFor(languages, project?.translations),
  )
  const [draft, setDraft] = useState<Draft>(initialDraft)
  const [translations, setTranslations] = useState<TranslationDraft[]>(initialTranslations)
  const [activeLanguage, setActiveLanguage] = useState(
    languages.find((language) => language.code === 'en')?.code ?? languages[0]?.code ?? '',
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const dirty =
    JSON.stringify(draft) !== JSON.stringify(initialDraft) ||
    JSON.stringify(translations) !== JSON.stringify(initialTranslations)

  const place = lineup.findIndex((entry) => entry.id === project?.id) + 1
  const preview = translations.find((entry) => entry.language_code === activeLanguage)
  const previewLabels = LINK_LABELS[activeLanguage] ?? LINK_LABELS.en
  const previewTags = tags.filter((tag) => draft.tagIds.includes(tag.id))
  const languageName =
    languages.find((language) => language.code === activeLanguage)?.name ?? activeLanguage

  const updateTranslation = (languageCode: string, patch: Partial<TranslationDraft>) =>
    setTranslations((previous) =>
      previous.map((entry) =>
        entry.language_code === languageCode ? { ...entry, ...patch } : entry,
      ),
    )

  const toggleTag = (tagId: number) =>
    setDraft((previous) => ({
      ...previous,
      tagIds: previous.tagIds.includes(tagId)
        ? previous.tagIds.filter((value) => value !== tagId)
        : [...previous.tagIds, tagId],
    }))

  const handleDelete = async () => {
    if (!project) return
    setDeleteError(null)
    try {
      await remove.mutateAsync(project.id)
      navigate('/admin/projects')
    } catch (caught) {
      setDeleteError(errorMessage(caught, 'Could not delete this project.'))
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (draft.projectTypeId === '' || draft.difficultyLevelId === '') {
      setError('Project type and difficulty level are both required.')
      return
    }

    const payload: ProjectWrite = {
      year: Number(draft.year),
      is_main: draft.isMain,
      // A project that becomes featured here joins the end of the home lineup;
      // its place among the others is changed on the Projects page.
      position:
        draft.isMain && !initialDraft.isMain ? lineup.length + 1 : Number(draft.position) || 0,
      project_type_id: draft.projectTypeId,
      difficulty_level_id: draft.difficultyLevelId,
      image_url: orNull(draft.imageUrl),
      git_url: orNull(draft.gitUrl),
      deploy_url: orNull(draft.deployUrl),
      tag_ids: draft.tagIds,
    }

    setSaving(true)
    try {
      // The record must exist before translations can hang off it, so the two
      // writes are ordered rather than concurrent.
      const saved = isNew
        ? await create.mutateAsync(payload)
        : await update.mutateAsync({ id: project.id, payload })

      await syncTranslations(PATH, saved.id, project?.translations ?? [], translations, true)
      navigate('/admin/projects')
    } catch (caught) {
      setError(errorMessage(caught, 'Could not save this project.'))
    } finally {
      setSaving(false)
    }
  }

  const title = isNew ? 'New project' : adminLabel(project.translations)

  return (
    <form onSubmit={handleSubmit} className='flex flex-col'>
      <nav aria-label='Breadcrumb' className='text-sm text-muted-foreground'>
        <Link to='/admin/projects' className='underline hover:text-foreground'>
          Projects
        </Link>
        <span aria-hidden='true' className='mx-2'>
          /
        </span>
        <span className='text-foreground'>{title}</span>
      </nav>
      <h1 className='mt-2 text-4xl leading-tight'>{title}</h1>

      <div className='mt-7 flex flex-wrap items-start gap-10'>
        <div className='flex min-w-0 flex-[999_1_560px] flex-col gap-9 pb-10'>
          <section aria-labelledby='text-heading' className='flex flex-col gap-4'>
            <h2 id='text-heading' className='text-xl'>
              Text
            </h2>
            <TranslationEditor
              languages={languages}
              drafts={translations}
              onChange={updateTranslation}
              withDescription
              active={activeLanguage}
              onActiveChange={setActiveLanguage}
            />
          </section>

          <section aria-labelledby='image-heading' className={SECTION}>
            <h2 id='image-heading' className='text-xl'>
              Screenshot
            </h2>
            <div className='flex flex-wrap items-start gap-5'>
              {draft.imageUrl.trim() !== '' ? (
                <img
                  src={draft.imageUrl}
                  alt='Current screenshot'
                  className='aspect-16/10 w-60 rounded-xl border border-primary/22 object-cover object-top'
                />
              ) : (
                <div className='grid aspect-16/10 w-60 place-items-center rounded-xl border border-dashed border-primary/30 text-sm text-muted-foreground'>
                  No screenshot yet
                </div>
              )}
              <div className='min-w-0 flex-[1_1_240px]'>
                <Field
                  label='Screenshot URL'
                  hint='Upload to your asset host, then paste the URL here. 1600 px wide works best.'
                >
                  {(fieldId, describedBy) => (
                    <TextInput
                      id={fieldId}
                      describedBy={describedBy}
                      type='url'
                      value={draft.imageUrl}
                      onChange={(imageUrl) => setDraft({ ...draft, imageUrl })}
                      placeholder='https://assets.gabrielmayorga.dev/portfolio/…'
                    />
                  )}
                </Field>
              </div>
            </div>
          </section>

          <section aria-labelledby='details-heading' className={SECTION}>
            <h2 id='details-heading' className='text-xl'>
              Links and details
            </h2>
            <div className='grid gap-5 md:grid-cols-2'>
              <Field label='Live site'>
                {(fieldId, describedBy) => (
                  <TextInput
                    id={fieldId}
                    describedBy={describedBy}
                    type='url'
                    value={draft.deployUrl}
                    onChange={(deployUrl) => setDraft({ ...draft, deployUrl })}
                  />
                )}
              </Field>
              <Field label='Code on GitHub'>
                {(fieldId, describedBy) => (
                  <TextInput
                    id={fieldId}
                    describedBy={describedBy}
                    type='url'
                    value={draft.gitUrl}
                    onChange={(gitUrl) => setDraft({ ...draft, gitUrl })}
                  />
                )}
              </Field>
            </div>
            <div className='grid gap-5 sm:grid-cols-3'>
              <Field label='Year' required>
                {(fieldId, describedBy) => (
                  <TextInput
                    id={fieldId}
                    describedBy={describedBy}
                    type='number'
                    value={draft.year}
                    onChange={(year) => setDraft({ ...draft, year })}
                    required
                  />
                )}
              </Field>
              <Field label='Type' required>
                {(fieldId, describedBy) => (
                  <Select
                    id={fieldId}
                    describedBy={describedBy}
                    value={draft.projectTypeId}
                    onChange={(projectTypeId) => setDraft({ ...draft, projectTypeId })}
                    options={projectTypes}
                  />
                )}
              </Field>
              <Field label='Difficulty' required>
                {(fieldId, describedBy) => (
                  <Select
                    id={fieldId}
                    describedBy={describedBy}
                    value={draft.difficultyLevelId}
                    onChange={(difficultyLevelId) => setDraft({ ...draft, difficultyLevelId })}
                    options={difficultyLevels}
                  />
                )}
              </Field>
            </div>
            <TagPicker label='Tags' available={tags} selected={draft.tagIds} onToggle={toggleTag} />
          </section>

          <section aria-labelledby='home-heading' className={SECTION}>
            <h2 id='home-heading' className='text-xl'>
              Home page
            </h2>
            <Checkbox
              label='Feature this project in the home showcase'
              checked={draft.isMain}
              onChange={(isMain) => setDraft({ ...draft, isMain })}
              hint={
                place > 0 && draft.isMain
                  ? `It is number ${place} of ${lineup.length}. Change the order on the Projects page.`
                  : draft.isMain
                    ? `It will join the end of the showcase, as number ${lineup.length + 1}.`
                    : undefined
              }
            />
          </section>
        </div>

        <aside
          aria-label='Preview'
          className='flex flex-[1_1_360px] flex-col gap-3 lg:sticky lg:top-24'
        >
          <p className='text-sm text-muted-foreground'>How it looks on the {languageName} site</p>
          <div className='flex flex-col gap-3 rounded-2xl border border-primary/22 bg-card p-5 shadow-[0_30px_60px_-40px_rgba(0,0,0,0.9)]'>
            {draft.imageUrl.trim() !== '' && (
              <img
                src={draft.imageUrl}
                alt=''
                className='aspect-16/10 w-full rounded-xl object-cover object-top'
              />
            )}
            <span className='text-sm text-accent tabular-nums'>{draft.year}</span>
            <h3 className='text-2xl leading-tight'>
              {preview?.title.trim() || (
                <span className='text-muted-foreground'>No title in {languageName}</span>
              )}
            </h3>
            {preview?.description.trim() && (
              <p className='text-[15px] text-body'>{preview.description}</p>
            )}
            {previewTags.length > 0 && (
              <ul className='flex flex-wrap gap-1.5'>
                {previewTags.map((tag) => (
                  <li
                    key={tag.id}
                    className='rounded-[10px] border border-border-strong bg-primary/10 px-2.5 py-1 text-[13px] text-body'
                  >
                    {tag.name}
                  </li>
                ))}
              </ul>
            )}
            {(draft.deployUrl.trim() || draft.gitUrl.trim()) && (
              <div className='flex flex-wrap gap-5'>
                {draft.deployUrl.trim() && (
                  <span className='project-link'>{previewLabels.open}</span>
                )}
                {draft.gitUrl.trim() && <span className='project-link'>{previewLabels.code}</span>}
              </div>
            )}
          </div>
        </aside>
      </div>

      <div className='sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-primary/16 bg-background/90 px-4 py-3.5 backdrop-blur-md sm:-mx-6 sm:px-6'>
        <p
          role='status'
          className={`hidden text-sm sm:block ${dirty ? 'text-amber-300' : 'text-muted-foreground'}`}
        >
          {dirty ? 'You have unsaved changes' : 'No changes yet'}
        </p>
        {error && (
          <p role='alert' className='w-full text-sm text-red-400 sm:order-last'>
            {error}
          </p>
        )}
        {!isNew && (
          <button
            type='button'
            onClick={() => {
              setDeleteError(null)
              setConfirmingDelete(true)
            }}
            className='min-h-9 cursor-pointer rounded-lg border border-red-400/35 px-3 text-sm text-red-300 hover:bg-red-400/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
          >
            Delete<span className='hidden sm:inline'> project</span>
          </button>
        )}
        <div className='ml-auto flex gap-2'>
          <Link
            to='/admin/projects'
            className='inline-flex min-h-11 items-center rounded-xl px-4 text-body hover:bg-primary/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
          >
            {dirty ? 'Discard' : 'Back'}
            <span className='hidden sm:inline'>&nbsp;{dirty ? 'changes' : 'to projects'}</span>
          </Link>
          <button
            type='submit'
            disabled={saving}
            className='bg-brand min-h-11 cursor-pointer rounded-xl px-6 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50'
          >
            {saving ? 'Saving…' : 'Save project'}
          </button>
        </div>
      </div>

      {!isNew && (
        <ConfirmDialog
          open={confirmingDelete}
          title='Delete this project?'
          message={`“${title}” will be permanently removed, along with its translations and tag links.`}
          busy={remove.isPending}
          error={deleteError}
          onConfirm={handleDelete}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </form>
  )
}

/** Loads everything the form needs, then hands it over as props. */
const ProjectFormPage = () => {
  const { id } = useParams<{ id: string }>()
  const isNew = id === 'new'

  useNoIndex(isNew ? 'New project — Admin' : 'Edit project — Admin')

  const { data: project, loading, error } = useAdminDetail<Project>(PATH, isNew ? undefined : id)
  const { options: projectTypes } = useLookupOptions(ADMIN_PATHS.projectTypes)
  const { options: difficultyLevels } = useLookupOptions(ADMIN_PATHS.difficultyLevels)
  const { options: tags } = useLookupOptions(ADMIN_PATHS.tags)
  const { languages, loading: loadingLanguages } = useLanguages()
  // Same query as the Projects page, so it is usually already cached.
  const { items: allProjects } = useAdminList<Project>(PATH, 0, 100)
  const lineup = allProjects
    .filter((entry) => entry.is_main)
    .sort((a, b) => a.position - b.position || a.id - b.id)

  if ((!isNew && loading) || loadingLanguages) {
    return <p className='text-muted-foreground'>Loading…</p>
  }

  if (error) {
    return (
      <p role='alert' className='text-red-400'>
        {error}
      </p>
    )
  }

  return (
    <ProjectForm
      // Remounts with freshly seeded state when the edited record changes.
      key={project?.id ?? 'new'}
      project={project}
      languages={languages}
      projectTypes={projectTypes}
      difficultyLevels={difficultyLevels}
      tags={tags}
      lineup={lineup}
    />
  )
}

export default ProjectFormPage
