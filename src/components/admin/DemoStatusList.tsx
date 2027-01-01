import { useDemoStatus } from '../../hooks/admin/useDemoStatus'
import type { DemoCheck, Project } from '../../types'
import { adminLabel } from '../../utils/adminLabel'

/** Slower than this and a visitor has probably given up. */
const SLOW_MS = 5000
/** How many recent checks the little bar chart shows (12 hours at one an hour). */
const BARS = 12
/** The cron runs hourly; past this, it has probably stopped. */
const OVERDUE_MS = 90 * 60 * 1000

const seconds = (ms: number) => `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`

const timeOf = (iso: string) =>
  // The API stores naive UTC; mark it as UTC so the browser converts it.
  new Date(iso.endsWith('Z') ? iso : `${iso}Z`).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })

const hostOf = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

type Verdict = { label: string; tone: string; dot: string }

const verdictOf = (last: DemoCheck | undefined): Verdict => {
  if (!last)
    return { label: 'Not checked yet', tone: 'text-muted-foreground', dot: 'bg-muted-foreground' }
  if (!last.ok) {
    const why = last.status_code ? `error ${last.status_code}` : 'no answer'
    return { label: `Down, ${why}`, tone: 'text-red-300', dot: 'bg-red-400' }
  }
  if ((last.response_ms ?? 0) > SLOW_MS)
    return { label: 'Slow to open', tone: 'text-amber-300', dot: 'bg-amber-300' }
  return { label: 'Up', tone: 'text-emerald-300', dot: 'bg-emerald-300' }
}

const LoadBars = ({ checks }: { checks: DemoCheck[] }) => {
  const recent = checks.slice(-BARS)
  if (recent.length === 0) return <span className='w-33' />
  // At least 3 s tall, so a row of fast checks reads as flat rather than spiky.
  const top = Math.max(3000, ...recent.map((c) => c.response_ms ?? 0))
  const label = recent.map((c) => (c.ok ? seconds(c.response_ms ?? 0) : 'down')).join(', ')
  return (
    <svg
      width={BARS * 11}
      height='30'
      role='img'
      aria-label={`Last ${recent.length} checks: ${label}`}
    >
      {recent.map((check, index) => {
        const ms = check.response_ms ?? 0
        const height = check.ok ? Math.max(3, Math.round((ms / top) * 28)) : 28
        const fill = !check.ok ? '#f87171' : ms > SLOW_MS ? '#f5c46b' : 'rgba(127,230,247,.55)'
        return (
          <rect
            key={check.checked_at}
            x={index * 11}
            y={30 - height}
            width='8'
            height={height}
            rx='2'
            fill={fill}
          />
        )
      })}
    </svg>
  )
}

/**
 * "Are the demos up?": the API pings every live link every hour (an
 * external cron calls it) and this lists the result per project.
 */
const DemoStatusList = ({ projects }: { projects: Project[] }) => {
  const { demos, loading, error, checkNow, fetchedAt } = useDemoStatus()
  const names = new Map(projects.map((p) => [p.id, adminLabel(p.translations)]))

  const lastChecks = demos.map((d) => d.history.at(-1)).filter((c): c is DemoCheck => !!c)
  const latest = lastChecks
    .map((c) => c.checked_at)
    .sort()
    .at(-1)
  // Naive UTC from the API, like timeOf.
  const overdue =
    latest !== undefined &&
    fetchedAt - new Date(latest.endsWith('Z') ? latest : `${latest}Z`).getTime() > OVERDUE_MS
  const slow = demos.find((d) => {
    const last = d.history.at(-1)
    return last?.ok && (last.response_ms ?? 0) > SLOW_MS
  })

  return (
    <section aria-labelledby='demo-heading'>
      <div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2'>
        <h2 id='demo-heading' className='text-2xl'>
          Are the demos up?
        </h2>
        <div className='flex flex-wrap items-center gap-3'>
          <p className={`text-sm ${overdue ? 'text-amber-300' : 'text-muted-foreground'}`}>
            {overdue && latest
              ? `No check since ${timeOf(latest)}. Is the hourly cron job still running?`
              : `Checked every hour.${latest ? ` Last check ${timeOf(latest)}.` : ''}`}
          </p>
          <button
            type='button'
            onClick={() => checkNow.mutate()}
            disabled={checkNow.isPending}
            className='inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-primary/28 bg-primary/10 px-3 text-sm font-medium hover:bg-primary/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-50'
          >
            {checkNow.isPending ? 'Checking…' : 'Check now'}
          </button>
        </div>
      </div>

      {loading && <p className='mt-4 text-muted-foreground'>Loading demo checks…</p>}
      {error && (
        <p role='alert' className='mt-4 text-red-400'>
          Could not load demo checks: {error}
        </p>
      )}
      {checkNow.error && (
        <p role='alert' className='mt-4 text-red-400'>
          The check did not finish: {checkNow.error.message}
        </p>
      )}

      {!loading && !error && demos.length === 0 && (
        <p className='mt-4 text-body'>
          No project has a live link yet. Add one in a project’s Links.
        </p>
      )}

      {demos.length > 0 && (
        <ul className='mt-3 border-t border-primary/14'>
          {demos.map((demo) => {
            const last = demo.history.at(-1)
            const verdict = verdictOf(last)
            return (
              <li
                key={demo.project_id}
                className='grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-x-5 gap-y-1 border-b border-primary/14 py-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto]'
              >
                <div className='min-w-0'>
                  <p className='text-foreground'>
                    {names.get(demo.project_id) ?? `Project ${demo.project_id}`}
                  </p>
                  <a
                    href={demo.url}
                    target='_blank'
                    rel='noreferrer'
                    className='block truncate text-sm text-muted-foreground hover:text-accent'
                  >
                    {hostOf(demo.url)}
                  </a>
                </div>
                <p className={`flex items-center gap-2 text-sm ${verdict.tone}`}>
                  <span
                    aria-hidden='true'
                    className={`size-2 flex-none rounded-full ${verdict.dot}`}
                  />
                  {verdict.label}
                </p>
                <span className='hidden min-w-13 text-right text-sm text-foreground tabular-nums sm:block'>
                  {last?.response_ms != null ? seconds(last.response_ms) : '–'}
                </span>
                <span className='hidden sm:block'>
                  <LoadBars checks={demo.history} />
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {slow && (
        <p className='mt-4 rounded-xl border border-amber-300/35 bg-amber-300/6 px-4 py-3 text-sm text-foreground'>
          {names.get(slow.project_id) ?? 'A demo'} took{' '}
          {seconds(slow.history.at(-1)?.response_ms ?? 0)} to open. It was probably asleep: free
          Render servers sleep after 15 minutes without visitors, and an hourly check doesn’t keep
          them awake.
        </p>
      )}
    </section>
  )
}

export default DemoStatusList
