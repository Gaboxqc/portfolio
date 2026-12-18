import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'

import ConfirmDialog from '../../components/admin/ConfirmDialog'
import DemoStatusList from '../../components/admin/DemoStatusList'
import NotesToSelf from '../../components/admin/NotesToSelf'
import { useAdminAll } from '../../hooks/admin/useAdminResource'
import useAdminAuth from '../../hooks/useAdminAuth'
import useNoIndex from '../../hooks/useNoIndex'
import { ADMIN_PATHS } from '../../services/admin/resources'
import { errorMessage } from '../../services/adminApi'
import { fetchSessions, revokeAllSessions } from '../../services/auth'
import type { Credential, Language, Project, Translation } from '../../types'

/** The site's Vercel Analytics, which counts visitors today. */
const ANALYTICS_URL = 'https://vercel.com/gabox08s-projects/portfolio/analytics'

const formatWhen = (iso: string | null) =>
  iso
    ? new Date(iso.endsWith('Z') ? iso : `${iso}Z`).toLocaleString([], {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'never'

/** "Chrome on Windows" from a user agent string, good enough to spot a stranger. */
const deviceOf = (agent: string | null) => {
  if (!agent) return 'Unknown device'
  const browser = /Edg\//.test(agent)
    ? 'Edge'
    : /Firefox\//.test(agent)
      ? 'Firefox'
      : /Chrome\//.test(agent)
        ? 'Chrome'
        : /Safari\//.test(agent)
          ? 'Safari'
          : 'A browser'
  const system = /iPhone|iPad/.test(agent)
    ? 'iPhone'
    : /Android/.test(agent)
      ? 'Android'
      : /Windows/.test(agent)
        ? 'Windows'
        : /Mac OS X/.test(agent)
          ? 'Mac'
          : /Linux/.test(agent)
            ? 'Linux'
            : null
  return system ? `${browser} on ${system}` : browser
}

const DANGER =
  'inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-red-400/40 px-3 text-sm font-medium text-red-300 hover:bg-red-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40'

const SiteSummary = ({ projects }: { projects: Project[] }) => {
  const courses = useAdminAll<Credential>(ADMIN_PATHS.courses)
  const certificates = useAdminAll<Credential>(ADMIN_PATHS.certifications)
  const languages = useAdminAll<Language>(ADMIN_PATHS.languages)

  const thisYear = new Date().getFullYear()
  const codes = languages.items.map((language) => language.code)
  const missing = (translations: Translation[]) =>
    codes.some((code) => !translations.some((t) => t.language_code === code && t.title.trim()))
  const untranslated = [...projects, ...courses.items, ...certificates.items].filter((entry) =>
    missing(entry.translations),
  ).length

  const rows: { count: number; text: ReactNode }[] = [
    {
      count: projects.length,
      text: (
        <>
          <Link to='/admin/projects'>projects</Link>, {projects.filter((p) => p.is_main).length} on
          the home page
        </>
      ),
    },
    {
      count: courses.items.length,
      text: (
        <>
          <Link to='/admin/courses'>courses</Link>,{' '}
          {courses.items.filter((c) => c.year === thisYear).length} from this year
        </>
      ),
    },
    {
      count: certificates.items.length,
      text: (
        <>
          <Link to='/admin/certifications'>certificates</Link>,{' '}
          {certificates.items.filter((c) => c.is_main).length} featured
        </>
      ),
    },
    {
      count: codes.length,
      text:
        untranslated === 0
          ? 'languages, every entry translated'
          : `languages, ${untranslated} ${untranslated === 1 ? 'entry is' : 'entries are'} missing one`,
    },
  ]

  const loading = courses.loading || certificates.loading || languages.loading

  return (
    <section aria-labelledby='site-heading' className='flex-[1_1_300px]'>
      <h2 id='site-heading' className='text-2xl'>
        The site right now
      </h2>
      {loading ? (
        <p className='mt-4 text-muted-foreground'>Counting…</p>
      ) : (
        <dl className='mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5'>
          {rows.map((row, index) => (
            <div key={index} className='contents'>
              <dt className='text-right font-medium text-foreground tabular-nums'>{row.count}</dt>
              <dd className='text-body [&_a]:text-accent [&_a]:hover:underline'>{row.text}</dd>
            </div>
          ))}
        </dl>
      )}

      <h2 className='mt-10 text-2xl'>Visitors</h2>
      <p className='mt-2 text-body'>
        Visit counts are in{' '}
        <a
          href={ANALYTICS_URL}
          target='_blank'
          rel='noreferrer'
          className='text-accent hover:underline'
        >
          Vercel Analytics
        </a>
        . They aren’t shown here yet.
      </p>
    </section>
  )
}

/**
 * Dashboard landing page: are the demos answering, what's on the site, notes,
 * and where you're signed in.
 */
const AdminOverviewPage = () => {
  useNoIndex('Overview — Admin')
  const { admin, logOut } = useAdminAuth()
  const projects = useAdminAll<Project>(ADMIN_PATHS.projects)

  const [confirming, setConfirming] = useState(false)
  const [revokeError, setRevokeError] = useState<string | null>(null)
  const [revoking, setRevoking] = useState(false)

  const sessions = useQuery({
    queryKey: ['admin', 'sessions'],
    queryFn: fetchSessions,
    staleTime: 0,
  })

  const active = (sessions.data ?? []).filter((session) => !session.revoked)

  const handleRevokeAll = async () => {
    setRevoking(true)
    setRevokeError(null)
    try {
      await revokeAllSessions()
      // The server closed this session too, so clear local state rather than
      // leaving a dashboard that 401s on the next action.
      await logOut()
    } catch (caught) {
      setRevokeError(errorMessage(caught, 'Could not revoke sessions.'))
      setRevoking(false)
    }
  }

  return (
    <div className='flex flex-col gap-12'>
      <div>
        <h1 className='text-4xl leading-tight'>Overview</h1>
        <p className='mt-2 text-body'>
          Signed in as {admin?.username}. Last sign-in {formatWhen(admin?.last_login_at ?? null)}.
        </p>
      </div>

      {projects.error && (
        <p role='alert' className='text-red-400'>
          Could not load projects: {projects.error}
        </p>
      )}

      <div className='flex flex-wrap items-start gap-12'>
        <div className='flex min-w-0 flex-[999_1_560px] flex-col gap-12'>
          <DemoStatusList projects={projects.items} />
          <NotesToSelf />
        </div>
        <SiteSummary projects={projects.items} />
      </div>

      <section aria-labelledby='sessions-heading'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h2 id='sessions-heading' className='text-2xl'>
              Where you’re signed in
            </h2>
            <p className='mt-1 text-sm text-muted-foreground'>
              If you don’t recognise one, sign out everywhere and sign in again.
            </p>
          </div>
          <button
            type='button'
            onClick={() => {
              setRevokeError(null)
              setConfirming(true)
            }}
            disabled={active.length === 0}
            className={DANGER}
          >
            Sign out everywhere
          </button>
        </div>

        {sessions.isLoading && (
          <p className='mt-4 text-sm text-muted-foreground'>Loading sessions…</p>
        )}

        {sessions.error && (
          <p role='alert' className='mt-4 text-sm text-red-400'>
            {errorMessage(sessions.error, 'Could not load sessions.')}
          </p>
        )}

        {revokeError && (
          <p role='alert' className='mt-4 text-sm text-red-400'>
            {revokeError}
          </p>
        )}

        {active.length > 0 && (
          <div className='mt-4 overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead>
                <tr className='text-left text-muted-foreground'>
                  <th className='py-2 pr-4 font-medium'>Device</th>
                  <th className='py-2 pr-4 font-medium'>Address</th>
                  <th className='py-2 font-medium'>Last used</th>
                </tr>
              </thead>
              <tbody>
                {active.map((session) => (
                  <tr key={session.id} className='border-t border-primary/14'>
                    <td className='py-3 pr-4' title={session.user_agent ?? undefined}>
                      {deviceOf(session.user_agent)}
                      {session.current && <span className='ml-2 text-accent'>this device</span>}
                    </td>
                    <td className='py-3 pr-4 text-body tabular-nums'>
                      {session.ip_address ?? 'unknown'}
                    </td>
                    <td className='py-3 text-body'>
                      {session.current ? 'Now' : formatWhen(session.last_used_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirming}
        title='Sign out of every session?'
        message={`This signs out ${active.length === 1 ? 'this device' : `all ${active.length} devices, including this one`}. You’ll need your password to come back.`}
        confirmLabel='Sign out everywhere'
        busy={revoking}
        onConfirm={handleRevokeAll}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}

export default AdminOverviewPage
