import UseLanguage from '../hooks/useLanguage'

const Footer = () => {
  const { translate } = UseLanguage()

  return (
    <footer className='border-t border-border text-sm text-muted-foreground'>
      <div className='container mx-auto flex flex-wrap justify-between gap-3 px-6 pt-7 pb-8'>
        <p>© {new Date().getFullYear()} Gabriel Mayorga</p>
        <p>
          {translate('footer.built')}{' '}
          <a
            href='https://github.com/Gaboxqc/portfolio'
            target='_blank'
            rel='noopener noreferrer'
            className='underline decoration-border-strong underline-offset-4 transition-colors hover:text-foreground'
          >
            {translate('footer.code')}
          </a>
        </p>
      </div>
    </footer>
  )
}

export default Footer
