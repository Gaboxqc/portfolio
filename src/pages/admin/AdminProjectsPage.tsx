import { useState } from 'react'
import { Link } from 'react-router'

import ConfirmDialog from '../../components/admin/ConfirmDialog'
import { useAdminList, useAdminMutations } from '../../hooks/admin/useAdminResource'
import useNoIndex from '../../hooks/useNoIndex'
import { errorMessage } from '../../services/adminApi'
import { ADMIN_PATHS, type ProjectWrite } from '../../services/admin/resources'
import { adminLabel } from '../../utils/adminLabel'
import type { Project } from '../../types'

const PATH = ADMIN_PATHS.projects

/** Far more than the portfolio will ever hold, so the board always sees every project. */
const LIMIT = 100

/** The order the public showcase uses: position first, id breaks ties. */
const byPosition = (a: Project, b: Project) => a.position - b.position || a.id - b.id

const stackOf = (project: Project) => project.tags.map((tag) => tag.name).join(', ')

const BUTTON =
  'inline-flex min-h-9 cursor-pointer items-center justify-center rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-35'
const OUTLINED = `${BUTTON} border border-primary/28 bg-primary/10 hover:bg-primary/18`
const QUIET = `${BUTTON} text-body hover:bg-primary/10 hover:text-foreground`

const Thumbnail = ({ project, className }: { project: Project; className: string }) =>
  project.image_url ? (
    <img
      src={project.image_url}
      alt=''
      className={`aspect-16/10 object-cover object-top ${className}`}
    />
  ) : (
    <div
      className={`grid aspect-16/10 place-items-center bg-primary/8 text-xs text-muted-foreground ${className}`}
    >
      No screenshot
    </div>
  )

const Arrow = ({ direction }: { direction: 'left' | 'right' }) => (
  <svg
    width='16'
    height='16'
    viewBox='0 0 16 16'
    aria-hidden='true'
    // One column on phones, so earlier/later reads as up/down there.
    className='rotate-90 sm:rotate-0'
  >
    <path
      d={direction === 'left' ? 'M10 3 5 8l5 5' : 'm6 3 5 5-5 5'}
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
)

/**
 * Projects as the home page sees them: the featured lineup in showcase order,
 * then everything else.
 *
 * Order and "featured" are edited here, where their effect is visible, rather
 * than as a number and a checkbox inside each project's form.
 */
const AdminProjectsPage = () => {
  useNoIndex('Projects — Admin')

  const { items, total, loading, error } = useAdminList<Project>(PATH, 0, LIMIT)
  const { update, remove } = useAdminMutations<Project, Partial<ProjectWrite>>(PATH)

  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const lineup = items.filter((project) => project.is_main).sort(byPosition)
  const rest = items
    .filter((project) => !project.is_main)
    .sort((a, b) => b.year - a.year || a.id - b.id)

  const run = async (writes: Promise<unknown>[], done: string) => {
    setBusy(true)
    setActionError(null)
    setStatus(null)
    try {
      await Promise.all(writes)
      setStatus(done)
    } catch (caught) {
      setActionError(errorMessage(caught, 'Could not save the home page order.'))
    } finally {
      setBusy(false)
    }
  }

  /** Writes positions 1..n for the new lineup, skipping projects already in place. */
  const saveOrder = (order: Project[], done: string) =>
    run(
      order
        .map((project, index) => ({ project, position: index + 1 }))
        .filter(({ project, position }) => project.position !== position)
        .map(({ project, position }) =>
          update.mutateAsync({ id: project.id, payload: { position } }),
        ),
      done,
    )

  const move = (index: number, step: -1 | 1) => {
    const order = [...lineup]
    ;[order[index], order[index + step]] = [order[index + step], order[index]]
    void saveOrder(order, 'Order saved')
  }

  const takeOff = (project: Project) =>
    run(
      [update.mutateAsync({ id: project.id, payload: { is_main: false } })],
      `${adminLabel(project.translations)} taken off the home page`,
    )

  const feature = (project: Project) =>
    run(
      [
        update.mutateAsync({
          id: project.id,
          payload: { is_main: true, position: lineup.length + 1 },
        }),
      ],
      `${adminLabel(project.translations)} added as number ${lineup.length + 1}`,
    )

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleteError(null)
    try {
      await remove.mutateAsync(pendingDelete.id)
      setPendingDelete(null)
    } catch (caught) {
      setDeleteError(errorMessage(caught, 'Could not delete this project.'))
    }
  }

  return (
    <div className='flex flex-col gap-10'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <div>
          <h1 className='text-4xl leading-tight'>Projects</h1>
          {!loading && !error && (
            <p className='mt-2 text-body'>
              {total} projects. {lineup.length} are featured on the home page.
            </p>
          )}
        </div>
        <Link
          to='/admin/projects/new'
          className='bg-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
        >
          New project
        </Link>
      </div>

      {loading && <p className='text-muted-foreground'>Loading projects…</p>}

      {error && (
        <p role='alert' className='text-red-400'>
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <section aria-labelledby='home-heading'>
            <div className='flex flex-wrap items-baseline gap-x-4 gap-y-1'>
              <h2 id='home-heading' className='text-2xl'>
                On the home page
              </h2>
              <p className='text-sm text-muted-foreground'>
                Visitors see these in this order, top to bottom of the showcase.
              </p>
              <p role='status' className='min-h-5 text-sm text-emerald-300 sm:ml-auto'>
                {busy ? 'Saving…' : status}
              </p>
            </div>

            {actionError && (
              <p role='alert' className='mt-2 text-sm text-red-400'>
                {actionError}
              </p>
            )}

            {lineup.length === 0 ? (
              <p className='mt-4 rounded-2xl border border-dashed border-primary/30 p-8 text-center text-body'>
                Nothing is featured yet. Use “Add to home page” on a project below.
              </p>
            ) : (
              <ol className='mt-4 grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-5'>
                {lineup.map((project, index) => {
                  const title = adminLabel(project.translations)
                  return (
                    <li
                      key={project.id}
                      className='flex flex-col overflow-hidden rounded-2xl border border-primary/22 bg-card shadow-[0_24px_48px_-32px_rgba(0,0,0,0.9)]'
                    >
                      <div className='relative'>
                        <Thumbnail project={project} className='block w-full' />
                        <span
                          aria-hidden='true'
                          className='text-heading absolute -bottom-0.5 left-0 px-3.5 text-6xl leading-none font-semibold tracking-tighter drop-shadow-[0_2px_6px_rgba(6,12,27,0.9)]'
                        >
                          {index + 1}
                        </span>
                      </div>
                      <div className='flex flex-1 flex-col gap-2 p-4 pb-3'>
                        <div className='flex items-baseline justify-between gap-2'>
                          <h3 className='text-lg leading-snug'>
                            <span className='sr-only'>Number {index + 1}: </span>
                            {title}
                          </h3>
                          <span className='text-sm text-accent tabular-nums'>{project.year}</span>
                        </div>
                        <p className='text-sm text-muted-foreground'>{stackOf(project)}</p>
                        <div className='mt-auto flex items-center gap-2 pt-2'>
                          <button
                            type='button'
                            aria-label={`Move ${title} earlier`}
                            disabled={busy || index === 0}
                            onClick={() => move(index, -1)}
                            className={`${OUTLINED} w-9 px-0`}
                          >
                            <Arrow direction='left' />
                          </button>
                          <button
                            type='button'
                            aria-label={`Move ${title} later`}
                            disabled={busy || index === lineup.length - 1}
                            onClick={() => move(index, 1)}
                            className={`${OUTLINED} w-9 px-0`}
                          >
                            <Arrow direction='right' />
                          </button>
                          <Link
                            to={`/admin/projects/${project.id}`}
                            className={`${OUTLINED} ml-auto`}
                          >
                            Edit
                          </Link>
                          <button
                            type='button'
                            disabled={busy}
                            onClick={() => takeOff(project)}
                            className={QUIET}
                          >
                            Take off
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
            <p className='mt-3 text-sm text-muted-foreground'>
              To feature another project, use “Add to home page” below. It joins at the end.
            </p>
          </section>

          <section aria-labelledby='rest-heading'>
            <h2 id='rest-heading' className='text-2xl'>
              Projects page only
            </h2>
            <p className='mt-1 text-sm text-muted-foreground'>
              Listed on the Projects page, newest first, but not in the home showcase.
            </p>

            {rest.length === 0 ? (
              <p className='mt-4 text-body'>Every project is on the home page.</p>
            ) : (
              <ul className='mt-4 border-t border-primary/14'>
                {rest.map((project) => {
                  const title = adminLabel(project.translations)
                  return (
                    <li
                      key={project.id}
                      className='flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-primary/14 py-3.5'
                    >
                      <Thumbnail
                        project={project}
                        className='w-28 rounded-lg border border-primary/18'
                      />
                      <div className='min-w-0 flex-[1_1_200px]'>
                        <div className='flex items-baseline gap-2.5'>
                          <h3 className='text-base leading-snug'>{title}</h3>
                          <span className='text-sm text-accent tabular-nums'>{project.year}</span>
                        </div>
                        <p className='mt-1 text-sm text-muted-foreground'>{stackOf(project)}</p>
                      </div>
                      <div className='flex flex-wrap gap-2'>
                        <button
                          type='button'
                          disabled={busy}
                          onClick={() => feature(project)}
                          className={OUTLINED}
                        >
                          Add to home page
                        </button>
                        <Link to={`/admin/projects/${project.id}`} className={QUIET}>
                          Edit
                        </Link>
                        <button
                          type='button'
                          onClick={() => {
                            setDeleteError(null)
                            setPendingDelete(project)
                          }}
                          className={`${QUIET} text-red-300 hover:text-red-200`}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title='Delete this project?'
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

export default AdminProjectsPage
