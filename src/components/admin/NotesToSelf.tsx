import { useState, type FormEvent } from 'react'

import { useAdminAll, useAdminMutations } from '../../hooks/admin/useAdminResource'
import { ADMIN_PATHS } from '../../services/admin/resources'
import type { Note } from '../../types'

const PATH = ADMIN_PATHS.notes

/** Reminders only the admin sees, stored in the API. */
const NotesToSelf = () => {
  const { items: notes, loading, error } = useAdminAll<Note>(PATH)
  const { create, update, remove } = useAdminMutations<Note, Partial<Note>>(PATH)
  const [draft, setDraft] = useState('')

  const failure = create.error ?? update.error ?? remove.error

  const add = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    create.mutate({ text }, { onSuccess: () => setDraft('') })
  }

  return (
    <section aria-labelledby='notes-heading'>
      <h2 id='notes-heading' className='text-2xl'>
        Notes to self
      </h2>
      <p className='mt-1 text-sm text-muted-foreground'>
        Reminders for yourself. Only you see these.
      </p>

      {loading && <p className='mt-4 text-muted-foreground'>Loading notes…</p>}
      {error && (
        <p role='alert' className='mt-4 text-red-400'>
          Could not load notes: {error}
        </p>
      )}
      {failure && (
        <p role='alert' className='mt-4 text-red-400'>
          Could not save the note: {failure.message}
        </p>
      )}

      {notes.length > 0 && (
        <ul className='mt-3 border-t border-primary/14'>
          {notes.map((note) => (
            <li key={note.id} className='flex items-center gap-2 border-b border-primary/14'>
              <label className='flex min-h-12 flex-1 cursor-pointer items-center gap-3 font-normal'>
                <input
                  type='checkbox'
                  checked={note.done}
                  onChange={() => update.mutate({ id: note.id, payload: { done: !note.done } })}
                  className='size-5 flex-none accent-accent'
                />
                <span
                  className={note.done ? 'text-muted-foreground line-through' : 'text-foreground'}
                >
                  {note.text}
                </span>
              </label>
              <button
                type='button'
                onClick={() => remove.mutate(note.id)}
                aria-label={`Delete note: ${note.text}`}
                className='grid size-9 flex-none cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-red-500/10 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-accent'
              >
                <span aria-hidden='true'>×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!loading && !error && notes.length === 0 && <p className='mt-4 text-body'>No notes yet.</p>}

      <form onSubmit={add} className='mt-3 flex max-w-140 gap-2'>
        <label className='flex-1'>
          <span className='sr-only'>New note</span>
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={500}
            placeholder='Add a note, like “Update the CV link”'
            className='h-11 w-full rounded-lg border border-primary/30 bg-background px-3 text-sm outline-none focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'
          />
        </label>
        <button
          type='submit'
          disabled={create.isPending || !draft.trim()}
          className='bg-brand inline-flex min-h-11 cursor-pointer items-center rounded-lg px-4 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50'
        >
          Add note
        </button>
      </form>
    </section>
  )
}

export default NotesToSelf
