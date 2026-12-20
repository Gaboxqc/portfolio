// Turns the app shell into real HTML for the public pages, so search engines
// and link previews that do not run JavaScript still see the content and the
// right title, description and canonical URL for each page.
//
// Runs after `vite build` (browser bundle in dist/) and `vite build --ssr`
// (renderer in dist-ssr/). If the API cannot be reached, a page keeps the
// plain app shell with its own meta tags, so a failed fetch never breaks a
// deploy.
import { readFile, writeFile } from 'node:fs/promises'

const ORIGIN = 'https://www.gabrielmayorga.dev'
const SITE_NAME = 'Gabriel Mayorga'
const DIST = new URL('../dist/', import.meta.url)
const TIMEOUT_MS = 90_000 // The API can take a while to wake up.

const en = JSON.parse(await readFile(new URL('../src/locales/en.json', import.meta.url), 'utf8'))

// Kept in step with the useDocumentMeta calls in src/pages.
const pages = [
  {
    path: '/',
    file: 'index.html',
    title: `${SITE_NAME} — ${en.hero.subtitle} (React & FastAPI)`,
    description: en.hero.body,
  },
  {
    path: '/projects',
    file: 'projects.html',
    title: `${en['project-section'].title} — ${SITE_NAME}`,
    description: en['project-section'].description,
  },
  {
    path: '/courses',
    file: 'courses.html',
    title: `${en['course-section'].title} — ${SITE_NAME}`,
    description: en['course-section'].description,
  },
]

const escapeAttr = (value) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// JSON inside a <script> must not be able to close the tag early.
const escapeScript = (value) => value.replace(/</g, '\\u003c')

const setMeta = (html, { path, title, description }) => {
  const url = `${ORIGIN}${path}`
  const replacements = [
    [/<title>[^<]*<\/title>/, `<title>${escapeAttr(title)}</title>`],
    [/(<link rel="canonical" href=")[^"]*/, `$1${url}`],
    [/(<meta property="og:url" content=")[^"]*/, `$1${url}`],
    [/(<meta property="og:title" content=")[^"]*/, `$1${escapeAttr(title)}`],
    [/(<meta name="twitter:title" content=")[^"]*/, `$1${escapeAttr(title)}`],
    [/(name="description"\s+content=")[^"]*/, `$1${escapeAttr(description)}`],
    [/(property="og:description"\s+content=")[^"]*/, `$1${escapeAttr(description)}`],
    [/(name="twitter:description"\s+content=")[^"]*/, `$1${escapeAttr(description)}`],
  ]
  return replacements.reduce((out, [pattern, replacement]) => {
    if (!pattern.test(out)) throw new Error(`prerender: index.html has no match for ${pattern}`)
    return out.replace(pattern, replacement)
  }, html)
}

const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms)),
  ])

const shell = await readFile(new URL('index.html', DIST), 'utf8')
if (!shell.includes('<div id="root"></div>'))
  throw new Error('prerender: no empty #root in index.html')

// The dashboard is not pre-rendered. It gets the untouched shell under its own
// name, since index.html is about to become the home page.
await writeFile(new URL('app.html', DIST), shell)

const { render } = await import(new URL('../dist-ssr/entry-server.js', import.meta.url).href)

let failures = 0
for (const page of pages) {
  let html = setMeta(shell, page)
  try {
    const result = await withTimeout(render(page.path), TIMEOUT_MS)
    html = html
      .replace('<div id="root"></div>', `<div id="root">${result.html}</div>`)
      .replace(
        '</head>',
        `  <script>window.__PRERENDER_STATE__=${escapeScript(JSON.stringify(result.state))}</script>\n  </head>`,
      )
    console.log(
      `prerender: ${page.path} -> ${page.file} (${Math.round(result.html.length / 1024)} KB)`,
    )
  } catch (error) {
    failures++
    console.warn(`prerender: ${page.path} kept the app shell: ${error?.message ?? error}`)
  }
  await writeFile(new URL(page.file, DIST), html)
}

if (failures)
  console.warn(`prerender: ${failures} of ${pages.length} pages fell back to the app shell`)
// React Query and axios can leave timers running; the build is done.
process.exit(0)
