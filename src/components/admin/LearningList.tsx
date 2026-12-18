import { useState } from 'react'
import { Link } from 'react-router'

import ConfirmDialog from './ConfirmDialog'
import { useAdminAll, useAdminMutations } from '../../hooks/admin/useAdminResource'
import useNoIndex from '../../hooks/useNoIndex'
import { errorMessage } from '../../services/adminApi'
import { ADMIN_PATHS } from '../../services/admin/resources'
import { adminLabel } from '../../utils/adminLabel'
import type { Credential } from '../../types'

type Kind = 'course' | 'certification'

const KINDS: Record<Kind, { path: string; route: string; plural: string; newLabel: string }> = {
  course: {
    path: ADMIN_PATHS.courses,
    route: '/admin/courses',
    plural: 'courses',
    newLabel: 'New course',
  },
  certification: {
    path: ADMIN_PATHS.certifications,
    route: '/admin/certifications',
    plural: 'certificates',
    newLabel: 'New certificate',
  },
}

const ALL = 'All'

const PILL =
  'inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/**
 * Courses and certificates on one page, as the public Learning page shows them.
 *
 * The whole catalogue is loaded at once and filtered in the browser: it is a
 * few dozen rows, and searching or filtering a paginated list would only ever
 * see one page of it.
 */
const LearningList = ({ kind }: { kind: Kind }) => {
  const config = KINDS[kind]
  useNoIndex('Learning — Admin')

  const { items, loading, error } = useAdminAll<Credential>(config.path)
  // The other tab's total, for its label. Cached once either page has been opened.
  const other = useAdminAll<Credential>(KINDS[kind === 'course' ? 'certification' : 'course'].path)
  const { remove } = useAdminMutations<unknown, unknown>(config.path)

  const [query, setQuery] = useState('')
  const [area, setArea] = useState(ALL)
  const [pendingDelete, setPendingDelete] = useState<Credential | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const search = query.trim().toLowerCase()
  const matchesSearch = items.filter((record) => {
    if (!search) return true
    const text = [
      ...record.translations.map((translation) => translation.title),
      ...record.tags.map((tag) => tag.name),
    ]
      .join(' ')
      .toLowerCase()
    return text.includes(search)
  })
  const shown = matchesSearch.filter((record) => area === ALL || record.category?.name === area)

  const areas = [
    ALL,
    ...new Set(items.map((record) => record.category?.name).filter((name) => name !== undefined)),
  ]
  const countIn = (name: string) =>
    name === ALL
      ? matchesSearch.length
      : matchesSearch.filter((record) => record.category?.name === name).length

  const years = [...new Set(shown.map((record) => record.year))].sort((a, b) => b - a)

  const counts = {
    course: kind === 'course' ? items.length : other.items.length,
    certification: kind === 'certification' ? items.length : other.items.length,
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleteError(null)
    try {
      await remove.mutateAsync(pendingDelete.id)
      setPendingDelete(null)
    } catch (caught) {
      setDeleteError(errorMessage(caught, `Could not delete this ${kind}.`))
    }
  }

  return (
    <div className='flex flex-col'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-4xl leading-tight'>Learning</h1>
          <p className='mt-2 text-body'>What the Learning page on the site shows.</p>
        </div>
        <Link
          to={`${config.route}/new`}
          className='bg-brand inline-flex min-h-11 items-center rounded-xl px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
        >
          {config.newLabel}
        </Link>
      </div>

      <div className='mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-primary/14 pb-5'>
        <nav
          aria-label='Learning sections'
          className='inline-flex gap-0.5 rounded-full border border-primary/20 bg-card/70 p-1'
        >
          {(['course', 'certification'] as const).map((entry) => (
            <Link
              key={entry}
              to={KINDS[entry].route}
              aria-current={entry === kind ? 'page' : undefined}
              className={`${PILL} ${
                entry === kind
                  ? 'bg-brand text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {entry === 'course' ? 'Courses' : 'Certificates'}
              <span className='tabular-nums'>{counts[entry] || ''}</span>
            </Link>
          ))}
        </nav>

        <div className='relative min-w-0 flex-[1_1_240px] sm:max-w-sm'>
          <label htmlFor='learning-search' className='sr-only'>
            Search by title or tag
          </label>
          <svg
            width='16'
            height='16'
            viewBox='0 0 16 16'
            aria-hidden='true'
            className='pointer-events-none absolute top-3.5 left-3 text-muted-foreground'
          >
            <circle cx='7' cy='7' r='4.5' fill='none' stroke='currentColor' strokeWidth='1.6' />
            <path
              d='m10.5 10.5 3 3'
              stroke='currentColor'
              strokeWidth='1.6'
              strokeLinecap='round'
            />
          </svg>
          <input
            id='learning-search'
            type='search'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Search by title or tag'
            className='h-11 w-full rounded-xl border border-primary/30 bg-background pr-3 pl-9 outline-none focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'
          />
        </div>

        {areas.length > 2 && (
          <div role='group' aria-label='Area' className='flex flex-wrap gap-2'>
            {areas.map((name) => {
              const selected = area === name
              return (
                <button
                  key={name}
                  type='button'
                  aria-pressed={selected}
                  onClick={() => setArea(name)}
                  className={`${PILL} ${
                    selected
                      ? 'bg-brand text-white'
                      : 'border border-primary/22 text-body hover:text-foreground'
                  }`}
                >
                  {name}
                  <span className='tabular-nums'>{countIn(name)}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {loading && <p className='mt-6 text-muted-foreground'>Loading {config.plural}…</p>}

      {error && (
        <p role='alert' className='mt-6 text-red-400'>
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <p role='status' className='mt-4 text-sm text-muted-foreground'>
            {shown.length === items.length
              ? `Showing all ${items.length} ${config.plural}`
              : `Showing ${shown.length} of ${items.length} ${config.plural}`}
          </p>

          {items.length === 0 && (
            <p className='mt-6 text-body'>
              No {config.plural} yet. Use “{config.newLabel}” to add the first one.
            </p>
          )}

          {items.length > 0 && shown.length === 0 && (
            <div className='mt-6 rounded-2xl border border-dashed border-primary/30 p-8 text-center text-body'>
              Nothing matches. Try another word, or{' '}
              <button
                type='button'
                onClick={() => {
                  setQuery('')
                  setArea(ALL)
                }}
                className='cursor-pointer underline hover:text-foreground'
              >
                clear the search and filters
              </button>
              .
            </div>
          )}

          {years.map((year) => (
            <section
              key={year}
              aria-label={String(year)}
              className='mt-6 grid gap-x-6 gap-y-2 md:grid-cols-[120px_minmax(0,1fr)]'
            >
              <h2
                aria-hidden='true'
                className='text-heading self-start text-4xl leading-none font-medium tabular-nums md:sticky md:top-24 md:pt-2.5'
              >
                {year}
              </h2>
              <ul className='border-t border-primary/14'>
                {shown
                  .filter((record) => record.year === year)
                  .map((record) => {
                    const title = adminLabel(record.translations)
                    return (
                      <li
                        key={record.id}
                        className='flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-primary/10 py-2.5'
                      >
                        {record.academy?.image_url ? (
                          <img
                            src={record.academy.image_url}
                            alt={record.academy.name}
                            width={18}
                            height={20}
                            className='h-5 w-[18px] flex-none object-contain'
                          />
                        ) : (
                          <span className='w-[18px] flex-none' aria-hidden='true' />
                        )}
                        <span className='min-w-0 flex-[1_1_260px]'>{title}</span>
                        <span className='w-32 text-sm text-muted-foreground'>
                          {record.category?.name ?? 'No area'}
                        </span>
                        <span className='hidden w-48 truncate text-sm text-muted-foreground lg:block'>
                          {record.tags.map((tag) => tag.name).join(', ')}
                        </span>
                        {kind === 'certification' && (
                          <span className='w-36 text-sm text-emerald-300'>
                            {record.is_main ? 'Featured' : ''}
                          </span>
                        )}
                        <span className='ml-auto flex gap-1'>
                          <Link
                            to={`${config.route}/${record.id}`}
                            aria-label={`Edit ${title}`}
                            className='inline-flex min-h-9 items-center rounded-lg px-3 text-sm text-body hover:bg-primary/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
                          >
                            Edit
                          </Link>
                          <button
                            type='button'
                            aria-label={`Delete ${title}`}
                            onClick={() => {
                              setDeleteError(null)
                              setPendingDelete(record)
                            }}
                            className='inline-flex min-h-9 cursor-pointer items-center rounded-lg px-3 text-sm text-muted-foreground hover:bg-red-400/10 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
                          >
                            Delete
                          </button>
                        </span>
                      </li>
                    )
                  })}
              </ul>
            </section>
          ))}
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete this ${kind === 'course' ? 'course' : 'certificate'}?`}
        message={
          pendingDelete
            ? `“${adminLabel(pendingDelete.translations)}” will be permanently removed, along with its translations and tag links.`
            : ''
        }
        busy={remove.isPending}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}

export default LearningList
