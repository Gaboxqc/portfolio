import { useId } from 'react'
import type { FilterOption } from '../../types'

interface FilterGroupProps {
  label: string
  items?: FilterOption[]
  selected?: number[]
  onToggle: (id: number) => void
  /** Display text for an option, e.g. a translated difficulty level. */
  formatLabel?: (item: FilterOption) => string
}

function FilterGroup({
  label,
  items = [],
  selected = [],
  onToggle,
  formatLabel = (item) => item.name,
}: FilterGroupProps) {
  const labelId = useId()

  if (!items.length) return null

  return (
    <div
      role='group'
      aria-labelledby={labelId}
      className='grid items-center gap-x-4 gap-y-2.5 md:grid-cols-[130px_minmax(0,1fr)]'
    >
      <p id={labelId} className='text-muted-foreground'>
        {label}
      </p>
      <div className='flex flex-wrap gap-2'>
        {items.map((item) => {
          const active = selected.includes(item.id)
          return (
            <button
              key={item.id}
              type='button'
              // Conveys the toggle state to screen readers, which colour alone cannot.
              aria-pressed={active}
              onClick={() => onToggle(item.id)}
              className={`min-h-10 cursor-pointer rounded-xl border px-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                active
                  ? 'bg-brand border-transparent text-white'
                  : 'border-border-strong text-muted-foreground hover:border-primary/60 hover:text-foreground'
              }`}
            >
              {formatLabel(item)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default FilterGroup
