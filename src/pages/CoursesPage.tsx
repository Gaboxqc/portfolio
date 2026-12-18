import { useMemo, useState } from 'react'
import { SearchIcon } from '../assets/icons/index'
import AcademyLogo from '../components/ui/AcademyLogo'
import PageHeader from '../components/ui/PageHeader'
import ResultsBar from '../components/ui/ResultsBar'
import useLanguage from '../hooks/useLanguage'
import useCourses from '../hooks/useCourses'
import useCertifications from '../hooks/useCertifications'
import useDocumentMeta from '../hooks/useDocumentMeta'
import getTranslation from '../utils/getTranslation'
import type { Course } from '../types'

const CoursesPage = () => {
  const { translate, locale } = useLanguage()

  useDocumentMeta({
    title: translate('course-section.title'),
    description: translate('course-section.description'),
    path: '/courses',
  })

  // All courses arrive in one request (74 today), so filtering happens here:
  // instant, and the area counts always match the list below them.
  const { courses, loading, error } = useCourses()
  const { certifications, loading: loadingCertifications } = useCertifications()

  const [area, setArea] = useState<string | null>(null)
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [search, setSearch] = useState('')

  // Category names come from the API (some in Spanish); translate known ones.
  const areaLabel = (name: string) => {
    const key = `course-section.categories.${name}`
    const label = translate(key)
    return label === key ? name : label
  }
  const title = (course: Course) => getTranslation(course.translations, locale).title

  const areas = useMemo(() => {
    const counts = new Map<string, number>()
    courses.forEach((c) => {
      if (c.category) counts.set(c.category.name, (counts.get(c.category.name) ?? 0) + 1)
    })
    return [...counts].sort((a, b) => b[1] - a[1])
  }, [courses])

  const tags = useMemo(
    () => [...new Set(courses.flatMap((c) => c.tags.map((t) => t.name)))],
    [courses],
  )

  const query = search.trim().toLowerCase()
  const filtered = courses.filter(
    (c) =>
      (!area || c.category?.name === area) &&
      // Any of the selected technologies, not all of them.
      (!selectedTags.length || c.tags.some((t) => selectedTags.includes(t.name))) &&
      (!query ||
        `${title(c)} ${c.tags.map((t) => t.name).join(' ')}`.toLowerCase().includes(query)),
  )

  // Newest year first; within a year, the most recently added course first.
  const years = [...new Set(filtered.map((c) => c.year))].sort((a, b) => b - a)
  const byYear = (year: number) =>
    filtered.filter((c) => c.year === year).sort((a, b) => b.id - a.id)

  const hasActiveFilters = Boolean(area) || selectedTags.length > 0 || query.length > 0

  const toggleTag = (tag: string) =>
    setSelectedTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    )

  const clearFilters = () => {
    setArea(null)
    setSelectedTags([])
    setSearch('')
  }

  const count = (n: number, one: string, many: string) =>
    n === 1 ? translate(one) : translate(many).replace('{n}', String(n))

  const sortedCertifications = [...certifications].sort(
    (a, b) => Number(b.is_main) - Number(a.is_main) || b.year - a.year,
  )

  return (
    <div className='container mx-auto flex flex-col gap-10 px-6 pt-32 pb-28'>
      <PageHeader
        backLabel={translate('course-section.back')}
        title={translate('course-section.title')}
        description={translate('course-section.description')}
      />

      <section className='grid gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]'>
        <div>
          <h2 className='mb-4 text-[22px] font-medium'>{translate('course-section.certs')}</h2>
          <div className='grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3.5'>
            {loadingCertifications &&
              [...Array(3)].map((_, i) => (
                <div key={i} className='h-48 animate-pulse rounded-2xl bg-muted-foreground/10' />
              ))}
            {sortedCertifications.map((cert) => {
              const certTitle = getTranslation(cert.translations, locale).title
              const body = (
                <>
                  <span className='flex items-center justify-between'>
                    <AcademyLogo
                      name={cert.academy?.name ?? ''}
                      imageUrl={cert.academy?.image_url}
                    />
                    <span className='text-[13px] text-muted-foreground'>{cert.year}</span>
                  </span>
                  <b className='text-base leading-[1.35] font-medium'>{certTitle}</b>
                  {cert.category && (
                    <span className='text-[13px] text-muted-foreground'>
                      {areaLabel(cert.category.name)}
                    </span>
                  )}
                  {cert.url && (
                    <span className='mt-auto text-sm text-link'>
                      {translate('course-section.view')}
                    </span>
                  )}
                </>
              )
              const className =
                'flex flex-col gap-2.5 rounded-2xl border border-border-strong bg-card p-4.5 transition'
              return cert.url ? (
                <a
                  key={cert.id}
                  href={cert.url}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={`${className} hover:-translate-y-0.5 hover:border-accent/60`}
                >
                  {body}
                </a>
              ) : (
                <div key={cert.id} className={className}>
                  {body}
                </div>
              )
            })}
          </div>
        </div>

        <div className='self-start rounded-[20px] border border-border bg-card p-5.5'>
          <h2 className='mb-4 text-[22px] font-medium'>{translate('course-section.areas')}</h2>
          <div
            role='group'
            aria-label={translate('course-section.areas')}
            className='flex flex-col gap-1.5'
          >
            {[[null, courses.length] as const, ...areas].map(([name, n]) => {
              const active = area === name
              return (
                <button
                  key={name ?? 'all'}
                  type='button'
                  aria-pressed={active}
                  onClick={() => setArea(name === null || active ? null : name)}
                  className={`grid cursor-pointer grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    name === null ? 'mb-2' : ''
                  } ${active ? 'border-accent/45 bg-accent/6' : 'border-transparent hover:bg-white/4'}`}
                >
                  <span>
                    {name === null ? translate('course-section.all-areas') : areaLabel(name)}
                  </span>
                  <span className='text-sm text-muted-foreground'>{n}</span>
                  <span className='col-span-full h-1.5 overflow-hidden rounded-md bg-white/6'>
                    <span
                      className='block h-full rounded-md bg-linear-to-r from-[#5468ff] via-[#3388f0] to-[#1aa3d1]'
                      style={{ width: `${courses.length ? (n / courses.length) * 100 : 0}%` }}
                    />
                  </span>
                </button>
              )
            })}
          </div>
          <p className='mt-3 text-[13px] text-muted-foreground'>
            {translate('course-section.area-note')}
          </p>
        </div>
      </section>

      <section className='flex flex-col gap-3.5'>
        <h2 className='mb-1 text-[22px] font-medium'>
          {translate('course-section.all')}{' '}
          <span className='ml-1.5 text-base font-normal text-muted-foreground'>
            {courses.length}
          </span>
        </h2>

        <label className='mb-2 flex h-13 items-center gap-2.5 rounded-[14px] border border-border-strong bg-background px-3.5 text-muted-foreground focus-within:border-accent'>
          <SearchIcon className='h-5 w-5 flex-none' />
          <input
            type='search'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className='h-full w-full bg-transparent text-foreground outline-0'
            placeholder={translate('course-section.search')}
            aria-label={translate('course-section.search')}
          />
        </label>

        {tags.length > 0 && (
          <div
            role='group'
            aria-label={translate('course-section.tag_filter')}
            className='grid items-center gap-x-4 gap-y-2.5 md:grid-cols-[130px_minmax(0,1fr)]'
          >
            <p className='text-muted-foreground'>{translate('course-section.tag_filter')}</p>
            <div className='flex flex-wrap gap-2'>
              {tags.map((tag) => {
                const active = selectedTags.includes(tag)
                return (
                  <button
                    key={tag}
                    type='button'
                    aria-pressed={active}
                    onClick={() => toggleTag(tag)}
                    className={`min-h-10 cursor-pointer rounded-xl border px-3.5 text-sm transition-colors ${
                      active
                        ? 'bg-brand border-transparent text-white'
                        : 'border-border-strong text-muted-foreground hover:border-primary/60 hover:text-foreground'
                    }`}
                  >
                    {tag}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <div className='mt-2'>
            <ResultsBar
              text={count(filtered.length, 'course-section.found-one', 'course-section.found')}
              clearLabel={translate('course-section.clear')}
              onClear={clearFilters}
            />
          </div>
        )}

        {loading && <div className='mt-6 h-64 animate-pulse rounded-xl bg-muted-foreground/10' />}
        {error && (
          <p role='alert' className='p-10 text-center text-red-400'>
            {translate('state.error')}
          </p>
        )}
        {!loading && !error && filtered.length === 0 && (
          <p className='py-10 text-center text-body'>{translate('state.no-courses')}</p>
        )}

        <div className='mt-4'>
          {years.map((year) => {
            const list = byYear(year)
            return (
              <div
                key={year}
                className='grid gap-2 border-t border-border py-7 md:grid-cols-[110px_minmax(0,1fr)] md:gap-6'
              >
                <h3 className='self-start text-[26px] font-medium text-muted-foreground md:sticky md:top-24 md:text-[34px]'>
                  {year}
                  <span className='ml-2 text-sm font-normal md:mt-1 md:ml-0 md:block'>
                    {count(
                      list.length,
                      'course-section.year-count-one',
                      'course-section.year-count',
                    )}
                  </span>
                </h3>
                <ul>
                  {list.map((course) => (
                    <li
                      key={course.id}
                      className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1.5 border-b border-white/5 px-1 py-3 last:border-b-0'
                    >
                      <span>{title(course)}</span>
                      {course.url && (
                        <a
                          href={course.url}
                          target='_blank'
                          rel='noopener noreferrer'
                          className='project-link row-span-2 text-sm whitespace-nowrap'
                        >
                          {translate('course-section.diploma')}
                        </a>
                      )}
                      {course.tags.length > 0 && (
                        <span className='flex flex-wrap gap-1.5'>
                          {course.tags.map((tag) => (
                            <span
                              key={tag.id}
                              className='rounded-lg border border-border px-2 text-xs text-muted-foreground'
                            >
                              {tag.name}
                            </span>
                          ))}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default CoursesPage
