import { Link } from 'react-router'
import useLanguage from '../../hooks/useLanguage'
import useCourses from '../../hooks/useCourses'
import useCertifications from '../../hooks/useCertifications'
import getTranslation from '../../utils/getTranslation'
import useLocalePath from '../../hooks/useLocalePath'

const RECENT_COUNT = 5

function CertificationsSection() {
  const { translate, locale } = useLanguage()
  const localePath = useLocalePath()
  // Same queries as the Learning page, so visiting it next is instant.
  const { courses, loading, error } = useCourses()
  const { certifications } = useCertifications()

  // The API returns courses oldest first; show the newest ones.
  const recent = [...courses].sort((a, b) => b.year - a.year || b.id - a.id).slice(0, RECENT_COUNT)
  const total = courses.length + certifications.length

  return (
    <section id={'learning'} className='py-14 md:py-20'>
      <div className='container mx-auto grid items-start gap-12 px-6 md:grid-cols-2'>
        <h2 className='text-heading text-[clamp(36px,4.4vw,52px)] leading-[1.1] font-medium'>
          {translate('learning.title')}
        </h2>

        <div className='flex flex-col gap-5'>
          {loading && <div className='h-64 animate-pulse rounded-xl bg-muted-foreground/10' />}
          {error && (
            <p role='alert' className='text-red-400'>
              {translate('state.error')}
            </p>
          )}
          {!loading && !error && (
            <>
              <p className='text-lg text-body md:text-[19px]'>
                {translate('learning.body').replace('{n}', String(total))}
              </p>
              <ol>
                {recent.map((course) => (
                  <li
                    key={course.id}
                    className='flex justify-between gap-4 border-t border-border py-3.5 text-[15px]'
                  >
                    <span className='font-medium'>
                      {getTranslation(course.translations, locale).title}
                    </span>
                    <span className='shrink-0 text-muted-foreground'>
                      {course.academy ? `${course.academy.name}, ` : ''}
                      {course.year}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
          <div>
            <Link to={localePath('/courses')} className='project-link'>
              {translate('learning.link')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export default CertificationsSection
