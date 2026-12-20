import { useLocation, useNavigate } from 'react-router'

interface PageHeaderProps {
  backLabel: string
  title: string
  description: string
  /** Where the back button goes when there is no history to go back to. */
  fallbackTo?: string
}

function PageHeader({ backLabel, title, description, fallbackTo = '/' }: PageHeaderProps) {
  const navigate = useNavigate()
  const { key } = useLocation()

  // 'default' means this is the first entry in the app's history stack (e.g. the
  // visitor landed here directly), so there is nothing to go back to.
  const handleBack = () => {
    if (key === 'default') navigate(fallbackTo)
    else navigate(-1)
  }

  return (
    <section className='flex flex-col'>
      <button
        type='button'
        onClick={handleBack}
        className='flex min-h-10 w-fit cursor-pointer items-center gap-2 text-muted-foreground transition-colors hover:text-accent'
      >
        <span
          aria-hidden='true'
          className='size-2.25 rotate-45 border-b-2 border-l-2 border-current'
        />
        {backLabel}
      </button>
      <h1 className='text-heading mt-5 mb-4 text-[clamp(44px,6vw,64px)] leading-[1.1] font-medium'>
        {title}
      </h1>
      <p className='max-w-[42em] text-lg text-body'>{description}</p>
    </section>
  )
}

export default PageHeader
