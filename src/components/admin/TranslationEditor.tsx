import { useState } from 'react'

import { Field, TextArea, TextInput } from './FormField'
import type { Language } from '../../types'
import type { TranslationDraft } from '../../services/admin/translations'

/** Roughly what reads well in the home showcase; a guide, not a limit. */
export const DESCRIPTION_GUIDE = 400

interface TranslationEditorProps {
  languages: Language[]
  drafts: TranslationDraft[]
  onChange: (languageCode: string, patch: Partial<TranslationDraft>) => void
  /** Projects carry a description; courses and certifications are title-only. */
  withDescription: boolean
  /** Pass both to let a parent follow the language being edited (the live preview does). */
  active?: string
  onActiveChange?: (languageCode: string) => void
}

/** The site's own order; languages it doesn't know go last. */
const ORDER = ['en', 'es', 'de']
const rank = (code: string) => (ORDER.includes(code) ? ORDER.indexOf(code) : ORDER.length)

const emptyDraft = (code: string): TranslationDraft => ({
  language_code: code,
  title: '',
  description: '',
})

/**
 * Per-language content, one language at a time behind an EN/ES/DE switch.
 *
 * A dot on each language says whether it is complete, so a missing German
 * description is visible without opening every tab. Languages come from the
 * API's own table, so a new one appears here without a frontend change. A
 * language left blank is not written, and clearing an existing one deletes it.
 */
const TranslationEditor = ({
  languages,
  drafts,
  onChange,
  withDescription,
  active,
  onActiveChange,
}: TranslationEditorProps) => {
  const ordered = [...languages].sort((a, b) => rank(a.code) - rank(b.code))
  const [ownActive, setOwnActive] = useState(ordered[0]?.code ?? '')
  const current = active ?? ownActive
  const select = (code: string) => (onActiveChange ? onActiveChange(code) : setOwnActive(code))

  if (languages.length === 0) {
    return (
      <p className='text-sm text-muted-foreground'>
        No languages are set up. Add them in the API first.
      </p>
    )
  }

  const draftFor = (code: string) =>
    drafts.find((entry) => entry.language_code === code) ?? emptyDraft(code)

  const isComplete = (code: string) => {
    const draft = draftFor(code)
    return draft.title.trim() !== '' && (!withDescription || draft.description.trim() !== '')
  }

  const language = ordered.find((entry) => entry.code === current) ?? ordered[0]
  const draft = draftFor(language.code)
  const length = draft.description.trim().length

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <p className='max-w-md text-sm text-muted-foreground'>
          Each language is saved separately. A language left empty is hidden on that version of the
          site.
        </p>
        <div
          role='group'
          aria-label='Language'
          className='inline-flex gap-0.5 rounded-full border border-primary/20 bg-card/70 p-1'
        >
          {ordered.map((entry) => {
            const selected = entry.code === language.code
            const complete = isComplete(entry.code)
            return (
              <button
                key={entry.code}
                type='button'
                aria-pressed={selected}
                onClick={() => select(entry.code)}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  selected ? 'bg-brand text-white' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {entry.code.toUpperCase()}
                <span
                  aria-hidden='true'
                  className={`h-1.5 w-1.5 rounded-full ${complete ? 'bg-emerald-300' : 'bg-red-300'}`}
                />
                <span className='sr-only'>{complete ? '(complete)' : '(missing text)'}</span>
              </button>
            )
          })}
        </div>
      </div>

      <Field label={`Title in ${language.name}`}>
        {(id, describedBy) => (
          <TextInput
            id={id}
            describedBy={describedBy}
            value={draft.title}
            onChange={(title) => onChange(language.code, { title })}
          />
        )}
      </Field>

      {withDescription && (
        <Field
          label={`Description in ${language.name}`}
          hint={`${length} characters. About ${DESCRIPTION_GUIDE} or fewer reads best in the home showcase.`}
        >
          {(id, describedBy) => (
            <TextArea
              id={id}
              describedBy={describedBy}
              rows={6}
              value={draft.description}
              onChange={(description) => onChange(language.code, { description })}
            />
          )}
        </Field>
      )}
    </div>
  )
}

export default TranslationEditor
