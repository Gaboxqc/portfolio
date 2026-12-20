// Turns the app shell into real HTML for the public pages, so search engines
// and link previews that do not run JavaScript still see the content and the
// right title, description and canonical URL for each page.
//
// Called by the prerender plugin in vite.config.ts once the browser bundle is
// in dist/ and the renderer in dist-ssr/. If the API cannot be reached, a page
// keeps the plain app shell with its own meta tags, so a failed fetch never
// breaks a deploy.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { DehydratedState } from '@tanstack/react-query'

const ORIGIN = 'https://www.gabrielmayorga.dev'
const SITE_NAME = 'Gabriel Mayorga'
const TIMEOUT_MS = 90_000 // The API can take a while to wake up.

interface Page {
  path: string
  file: string
  title: string
  description: string
}

type Render = (url: string) => Promise<{ html: string; state: DehydratedState }>

// Kept in step with the useDocumentMeta calls in src/pages.
const pagesFrom = (en: Record<string, Record<string, string>>): Page[] => [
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

const escapeAttr = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// JSON inside a <script> must not be able to close the tag early.
const escapeScript = (value: string) => value.replace(/</g, '\\u003c')

const setMeta = (html: string, { path, title, description }: Page) => {
  const url = `${ORIGIN}${path}`
  const replacements: [RegExp, string][] = [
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

// Clears its timer either way, so a finished build is not held open by it.
const withTimeout = async <T>(promise: Promise<T>, ms: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms)
  })
  try {
    return await Promise.race([promise, timeout])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Rewrites index.html, projects.html and courses.html in `distDir` (the
 * browser build). `rendererPath` is the SSR bundle's entry file.
 */
export async function prerender(distDir: string, rendererPath: string, localesDir: string) {
  const en = JSON.parse(await readFile(join(localesDir, 'en.json'), 'utf8'))
  const pages = pagesFrom(en)
  const { render } = (await import(pathToFileURL(rendererPath).href)) as { render: Render }

  const shell = await readFile(join(distDir, 'index.html'), 'utf8')
  if (!shell.includes('<div id="root"></div>'))
    throw new Error('prerender: no empty #root in index.html')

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
      console.warn(
        `prerender: ${page.path} kept the app shell: ${error instanceof Error ? error.message : error}`,
      )
    }
    await writeFile(join(distDir, page.file), html)
  }

  if (failures)
    console.warn(`prerender: ${failures} of ${pages.length} pages fell back to the app shell`)
}
