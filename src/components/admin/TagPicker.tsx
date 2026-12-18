import { useId } from 'react'

import type { Tag } from '../../types'

interface TagPickerProps {
  label: string
  available: Tag[]
  selected: number[]
  onToggle: (id: number) => void
}

/**
 * Multi-select for tags, as a group of toggle buttons.
 *
 * A native `<select multiple>` is notoriously awkward — ctrl-clicking to
 * deselect loses the whole selection on a mis-click. Toggle buttons carry their
 * state in `aria-pressed`, so the selection is announced rather than only
 * coloured, matching the public site's filter chips.
 */
const TagPicker = ({ label, available, selected, onToggle }: TagPickerProps) => {
  const labelId = useId()

  return (
    <div role='group' aria-labelledby={labelId} className='flex flex-col gap-2'>
      <p id={labelId} className='text-sm text-muted-foreground'>
        {label}
      </p>

      {available.length === 0 ? (
        <p className='text-xs text-muted-foreground/70'>
          No tags exist yet. Add some under Tags and lists first.
        </p>
      ) : (
        <div className='flex flex-wrap gap-2'>
          {available.map((tag) => {
            const isSelected = selected.includes(tag.id)
            return (
              <button
                key={tag.id}
                type='button'
                aria-pressed={isSelected}
                onClick={() => onToggle(tag.id)}
                className={`min-h-9 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isSelected
                    ? 'bg-brand border-transparent text-white'
                    : 'border-primary/22 text-body hover:border-primary/45 hover:text-foreground'
                }`}
              >
                {tag.name}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default TagPicker
