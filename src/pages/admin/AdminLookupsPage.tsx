import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import AcademyLogo from '../../components/ui/AcademyLogo'
import ConfirmDialog from '../../components/admin/ConfirmDialog'
import { useAdminAll, useAdminList, useAdminMutations } from '../../hooks/admin/useAdminResource'
import useNoIndex from '../../hooks/useNoIndex'
import { errorMessage } from '../../services/adminApi'
import { ADMIN_PATHS } from '../../services/admin/resources'
import type { Credential, FilterOption, Project } from '../../types'

interface LookupWrite {
  name: string
  /** Academies only; the other tables reject unknown fields. */
  image_url?: string | null
}

/** An academy row carries a logo alongside its name. */
interface LookupRow extends FilterOption {
  image_url?: string | null
}

/** Which id a record points at in each table, so usage can be counted. */
type Usage = Map<number, number>

const TABLES = [
  {
    key: 'tags',
    label: 'Tags',
    one: 'tag',
    note: 'Shown under each project, course and certificate.',
    path: ADMIN_PATHS.tags,
  },
  {
    key: 'categories',
    label: 'Areas',
    one: 'area',
    note: 'Group courses on the Learning page and its “By area” bars.',
    path: ADMIN_PATHS.categories,
  },
  {
    key: 'projectTypes',
    label: 'Project types',
    one: 'type',
    note: 'The kind of project.',
    path: ADMIN_PATHS.projectTypes,
  },
  {
    key: 'difficultyLevels',
    label: 'Difficulty levels',
    one: 'level',
    note: 'Shown as a level on each project.',
    path: ADMIN_PATHS.difficultyLevels,
  },
  // Academies are the one list that is not just a name: their logo is shown
  // beside every course and certification from that academy.
  {
    key: 'academies',
    label: 'Academies',
    one: 'academy',
    note: 'Their logo appears next to every course and certificate.',
    path: ADMIN_PATHS.academies,
    withLogo: true,
  },
] as const

type TableKey = (typeof TABLES)[number]['key']

const count = (ids: (number | undefined)[]): Usage => {
  const usage: Usage = new Map()
  for (const id of ids) if (id !== undefined) usage.set(id, (usage.get(id) ?? 0) + 1)
  return usage
}

/** How many projects, courses and certificates use each entry, per table. */
const useUsage = (): { usage: Record<TableKey, Usage>; ready: boolean } => {
  const projects = useAdminAll<Project>(ADMIN_PATHS.projects)
  const courses = useAdminAll<Credential>(ADMIN_PATHS.courses)
  const certifications = useAdminAll<Credential>(ADMIN_PATHS.certifications)
  const credentials = [...courses.items, ...certifications.items]

  return {
    ready: !projects.loading && !courses.loading && !certifications.loading,
    usage: {
      tags: count(
        [...projects.items, ...credentials].flatMap((record) => record.tags.map((tag) => tag.id)),
      ),
      categories: count(credentials.map((record) => record.category?.id)),
      academies: count(credentials.map((record) => record.academy?.id)),
      projectTypes: count(projects.items.map((record) => record.project_type?.id)),
      difficultyLevels: count(projects.items.map((record) => record.difficulty_level?.id)),
    },
  }
}

/**
 * One lookup table: list, add, rename inline, delete.
 *
 * These are `id + name` rows, so a dedicated form screen per record would be
 * more clicks than content. Everything happens in place.
 */
const LookupTable = ({
  label,
  one,
  note,
  path,
  usage,
  usageReady,
  withLogo = false,
}: {
  label: string
  one: string
  note: string
  path: string
  usage: Usage
  usageReady: boolean
  withLogo?: boolean
}) => {
  const queryClient = useQueryClient()
  const { items, loading, error } = useAdminList<LookupRow>(path, 0, 100)
  const { create, update, remove } = useAdminMutations<LookupRow, LookupWrite>(path)

  const [newName, setNewName] = useState('')
  const [newLogo, setNewLogo] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState('')
  const [editingLogo, setEditingLogo] = useState('')
  const [pendingDelete, setPendingDelete] = useState<LookupRow | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Dropdowns elsewhere read these through a different query key, so they need
  // refreshing too or a newly added tag will not appear in a form until reload.
  const refreshOptions = () =>
    queryClient.invalidateQueries({ queryKey: ['admin', path, 'options'] })

  // Sending image_url to a name-only table would be rejected, so it is only
  // included where it exists. An empty box clears the logo rather than skipping
  // it, which is how the user removes one.
  const payloadFor = (name: string, logo: string): LookupWrite => ({
    name: name.trim(),
    ...(withLogo ? { image_url: logo.trim() === '' ? null : logo.trim() } : {}),
  })

  const runAction = async (action: () => Promise<unknown>, fallback: string) => {
    setActionError(null)
    try {
      await action()
      await refreshOptions()
      return true
    } catch (caught) {
      setActionError(errorMessage(caught, fallback))
      return false
    }
  }

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (newName.trim() === '') return
    const ok = await runAction(
      () => create.mutateAsync(payloadFor(newName, newLogo)),
      `Could not add this ${one}.`,
    )
    if (ok) {
      setNewName('')
      setNewLogo('')
    }
  }

  const handleRename = async (id: number) => {
    if (editingName.trim() === '') return
    const ok = await runAction(
      () => update.mutateAsync({ id, payload: payloadFor(editingName, editingLogo) }),
      'Could not save this entry.',
    )
    if (ok) setEditingId(null)
  }

  const handleDelete = async () => {
    if (!pendingDelete) return
    const ok = await runAction(
      () => remove.mutateAsync(pendingDelete.id),
      // The API answers 409 when something still references the row, which is
      // the common case here and worth surfacing verbatim.
      'Could not delete this entry.',
    )
    if (ok) setPendingDelete(null)
  }

  const CHIP_BUTTON =
    'grid h-7 w-7 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-primary/15 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'
  const INPUT =
    'h-10 min-w-0 flex-1 rounded-lg border border-primary/30 bg-background px-3 text-sm outline-none focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'
  // Stacked under a row, where flex-1 would collapse its height.
  const INPUT_BLOCK = INPUT.replace('min-w-0 flex-1', 'w-full')
  const SMALL_BUTTON =
    'inline-flex h-10 cursor-pointer items-center rounded-lg border border-primary/28 bg-primary/10 px-4 text-sm font-medium hover:bg-primary/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <section aria-labelledby={`${path}-heading`} className='flex flex-col gap-3'>
      <div>
        <h2 id={`${path}-heading`} className='text-xl'>
          {label}
        </h2>
        <p className='mt-1 text-sm text-muted-foreground'>{note}</p>
      </div>

      {error && (
        <p role='alert' className='text-sm text-red-400'>
          {error}
        </p>
      )}
      {actionError && (
        <p role='alert' className='text-sm text-red-400'>
          {actionError}
        </p>
      )}

      {loading ? (
        <div className='h-20 animate-pulse rounded-lg bg-muted-foreground/10' />
      ) : (
        <ul className={withLogo ? 'flex flex-col' : 'flex flex-wrap gap-2'}>
          {items.map((item) => {
            const uses = usage.get(item.id) ?? 0
            // Until usage is known, deleting is not offered at all, rather than
            // offered on entries that turn out to be in use.
            const deletable = usageReady && uses === 0

            if (editingId === item.id) {
              return (
                <li key={item.id} className='flex w-full flex-col gap-2 py-1'>
                  <div className='flex gap-2'>
                    <input
                      value={editingName}
                      onChange={(event) => setEditingName(event.target.value)}
                      aria-label={`New name for ${item.name}`}
                      autoFocus
                      className={INPUT}
                    />
                    <button
                      type='button'
                      onClick={() => handleRename(item.id)}
                      className={SMALL_BUTTON}
                    >
                      Save
                    </button>
                    <button
                      type='button'
                      onClick={() => setEditingId(null)}
                      className='h-10 cursor-pointer rounded-lg px-3 text-sm text-body hover:bg-primary/10 hover:text-foreground'
                    >
                      Cancel
                    </button>
                  </div>
                  {withLogo && (
                    <input
                      type='url'
                      value={editingLogo}
                      onChange={(event) => setEditingLogo(event.target.value)}
                      placeholder='Logo URL (leave empty for none)'
                      aria-label={`Logo URL for ${item.name}`}
                      className={INPUT_BLOCK}
                    />
                  )}
                </li>
              )
            }

            const actions = (
              <>
                <button
                  type='button'
                  aria-label={`Rename ${item.name}`}
                  onClick={() => {
                    setEditingId(item.id)
                    setEditingName(item.name)
                    setEditingLogo(item.image_url ?? '')
                    setActionError(null)
                  }}
                  className={CHIP_BUTTON}
                >
                  <svg width='13' height='13' viewBox='0 0 14 14' aria-hidden='true'>
                    <path
                      d='M2 12h2.5L11 5.5 8.5 3 2 9.5V12Z'
                      fill='none'
                      stroke='currentColor'
                      strokeWidth='1.4'
                      strokeLinejoin='round'
                    />
                  </svg>
                </button>
                {deletable && (
                  <button
                    type='button'
                    aria-label={`Delete ${item.name}`}
                    onClick={() => {
                      setActionError(null)
                      setPendingDelete(item)
                    }}
                    className={`${CHIP_BUTTON} hover:text-red-300`}
                  >
                    <svg width='12' height='12' viewBox='0 0 12 12' aria-hidden='true'>
                      <path
                        d='m3 3 6 6M9 3l-6 6'
                        stroke='currentColor'
                        strokeWidth='1.6'
                        strokeLinecap='round'
                      />
                    </svg>
                  </button>
                )}
              </>
            )

            const usesLabel = usageReady ? (
              <span className='text-[13px] text-muted-foreground tabular-nums'>
                {uses}
                <span className='sr-only'> {uses === 1 ? 'entry uses' : 'entries use'} it</span>
              </span>
            ) : null

            return withLogo ? (
              <li
                key={item.id}
                className='flex items-center gap-3 border-b border-primary/12 py-2.5 first:border-t'
              >
                <AcademyLogo name={item.name} imageUrl={item.image_url} />
                <span className='flex-1'>{item.name}</span>
                {usesLabel}
                {actions}
              </li>
            ) : (
              <li
                key={item.id}
                className='inline-flex min-h-9 items-center gap-1.5 rounded-full border border-primary/20 bg-primary/6 py-0.5 pr-1 pl-3'
              >
                <span className='text-sm'>{item.name}</span>
                {usesLabel}
                {actions}
              </li>
            )
          })}
        </ul>
      )}

      <form onSubmit={handleAdd} className='flex max-w-md flex-col gap-2'>
        <div className='flex gap-2'>
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder={`Add ${/^[aeiou]/.test(one) ? 'an' : 'a'} ${one}`}
            aria-label={`New ${one}`}
            className={INPUT}
          />
          <button
            type='submit'
            disabled={newName.trim() === '' || create.isPending}
            className={SMALL_BUTTON}
          >
            Add
          </button>
        </div>
        {withLogo && (
          <input
            type='url'
            value={newLogo}
            onChange={(event) => setNewLogo(event.target.value)}
            placeholder='Logo URL (optional)'
            aria-label={`Logo URL for the new ${one}`}
            className={INPUT_BLOCK}
          />
        )}
      </form>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete “${pendingDelete?.name ?? ''}”?`}
        message={`Nothing uses this ${one}, so deleting it changes nothing on the site.`}
        busy={remove.isPending}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  )
}

const AdminLookupsPage = () => {
  useNoIndex('Tags and lists — Admin')
  const { usage, ready } = useUsage()

  return (
    <div className='flex flex-col gap-8'>
      <div>
        <h1 className='text-4xl leading-tight'>Tags and lists</h1>
        <p className='mt-2 max-w-2xl text-body'>
          The names you pick from when you edit a project or course. The number says how many
          entries use each one. Only unused names can be deleted.
        </p>
      </div>

      <div className='grid gap-x-12 gap-y-10 lg:grid-cols-2'>
        {TABLES.map((table) => (
          <LookupTable
            key={table.key}
            label={table.label}
            one={table.one}
            note={table.note}
            path={table.path}
            usage={usage[table.key]}
            usageReady={ready}
            withLogo={'withLogo' in table && table.withLogo}
          />
        ))}
      </div>
    </div>
  )
}

export default AdminLookupsPage
