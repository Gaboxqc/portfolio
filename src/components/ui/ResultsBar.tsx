import { CloseIcon } from '../../assets/icons/index'

interface ResultsBarProps {
  /** Already-formatted count, e.g. "3 projects found". */
  text: string
  clearLabel: string
  onClear: () => void
}

function ResultsBar({ text, clearLabel, onClear }: ResultsBarProps) {
  return (
    <div className='flex items-center justify-between gap-3 rounded-[14px] border border-border bg-card py-2.5 pr-3 pl-4.5 text-sm text-body'>
      <span aria-live='polite'>{text}</span>
      <button
        type='button'
        onClick={onClear}
        className='flex min-h-10 cursor-pointer items-center gap-1 rounded-[10px] border border-border bg-primary/20 px-3.5 text-sm font-normal text-body hover:text-foreground'
      >
        <CloseIcon className='h-4 w-4' />
        {clearLabel}
      </button>
    </div>
  )
}

export default ResultsBar
