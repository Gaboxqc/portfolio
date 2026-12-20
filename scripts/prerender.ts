// Turns the app shell into real HTML for the public pages, so search engines
// and link previews that do not run JavaScript still see the content and the
// right title, description and canonical URL for each page. Also writes one
// page per project and the sitemap, both from the API's project list.
//
// Called by the prerender plugin in vite.config.ts once the browser bundle is
// in dist/ and the renderer in dist-ssr/. If the API cannot be reached, a page
// keeps the plain app shell with its own meta tags, so a failed fetch never
// breaks a deploy.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { DehydratedState } from '@tanstack/react-query'
import type { Project } from '../src/types'
import projectSlug from '../src/utils/projectSlug'
import metaDescription from '../src/utils/metaDescription'
import { LOCALES, localizePath, OG_LOCALES, type Locale } from '../src/i18n/paths'
import { alternateLinks } from '../src/i18n/alternates'

const ORIGIN = 'https://www.gabrielmayorga.dev'
const SITE_NAME = 'Gabriel Mayorga'
const TIMEOUT_MS = 90_000 // The API can take a while to wake up.

interface Page {
  /** The page's root path ('/projects'); `url` is the one in its language. */
  path: string
  locale: Locale
  url: string
  file: string
  title: string
  description: string
  /** Share image, when the page has its own. */
  image?: string
  /** Extra JSON-LD for this page. */
  structuredData?: object
}

// The live apps served under this domain by vercel.json; listed in the sitemap.
const APP_PATHS = ['/statpitch', '/vendor', '/umi', '/gameradar']

type Render = (url: string) => Promise<{ html: string; state: DehydratedState }>

type Dictionary = Record<string, Record<string, string>>

/** '/' -> index.html, '/es' -> es.html, '/es/projects/umi' -> es/projects/umi.html */
const fileFor = (url: string) => (url === '/' ? 'index.html' : `${url.slice(1)}.html`)

const page = (
  path: string,
  locale: Locale,
  fields: Omit<Page, 'path' | 'locale' | 'url' | 'file'>,
) => {
  const url = localizePath(path, locale)
  return { path, locale, url, file: fileFor(url), ...fields }
}

// Kept in step with the useDocumentMeta calls in src/pages.
const sitePages = (locale: Locale, dict: Dictionary): Page[] => [
  page('/', locale, {
    title: `${SITE_NAME} — ${dict.hero.subtitle} (React & FastAPI)`,
    description: dict.hero.body,
  }),
  page('/projects', locale, {
    title: `${dict['project-section'].title} — ${SITE_NAME}`,
    description: dict['project-section'].description,
  }),
  page('/courses', locale, {
    title: `${dict['course-section'].title} — ${SITE_NAME}`,
    description: dict['course-section'].description,
  }),
]

const projectPages = (projects: Project[], locale: Locale, dict: Dictionary): Page[] =>
  projects.map((project) => {
    const translation =
      project.translations.find((t) => t.language_code === locale) ??
      project.translations.find((t) => t.language_code === 'en') ??
      project.translations[0]
    const slug = projectSlug(project.translations)
    const path = `/projects/${slug}`
    const url = `${ORIGIN}${localizePath(path, locale)}`
    const title = translation?.title ?? slug
    return page(path, locale, {
      title: `${title} — ${SITE_NAME}`,
      description: metaDescription(translation?.description ?? ''),
      image: project.image_url ?? undefined,
      structuredData: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CreativeWork',
            '@id': `${url}#project`,
            name: title,
            description: translation?.description ?? '',
            url,
            inLanguage: locale,
            ...(project.image_url && { image: project.image_url }),
            dateCreated: String(project.year),
            keywords: project.tags.map((tag) => tag.name).join(', '),
            ...(project.git_url && { codeRepository: project.git_url }),
            ...(project.deploy_url && { sameAs: project.deploy_url }),
            author: { '@id': `${ORIGIN}/#person` },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: dict.navbar.home,
                item: `${ORIGIN}${localizePath('/', locale)}`,
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: dict.navbar.projects,
                item: `${ORIGIN}${localizePath('/projects', locale)}`,
              },
              { '@type': 'ListItem', position: 3, name: title, item: url },
            ],
          },
        ],
      },
    })
  })

const fetchProjects = async (apiUrl: string | undefined): Promise<Project[]> => {
  if (!apiUrl) throw new Error('VITE_API_URL is not set')
  const response = await fetch(`${apiUrl}/projects?offset=0&limit=100`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`the API answered ${response.status}`)
  return (await response.json()) as Project[]
}

const sitemap = (paths: string[]) =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!-- Written at build time by scripts/prerender.ts. -->',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((path) => `  <url><loc>${ORIGIN}${path}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')

const escapeAttr = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

// JSON inside a <script> must not be able to close the tag early.
const escapeScript = (value: string) => value.replace(/</g, '\\u003c')

const setMeta = (html: string, page: Page) => {
  const { path, locale, title, description, image, structuredData } = page
  const url = `${ORIGIN}${page.url}`
  const replacements: [RegExp, string][] = [
    [/<html lang="[^"]*"/, `<html lang="${locale}"`],
    [/(<meta property="og:locale" content=")[^"]*/, `$1${OG_LOCALES[locale]}`],
    [/<title>[^<]*<\/title>/, `<title>${escapeAttr(title)}</title>`],
    [/(<link rel="canonical" href=")[^"]*/, `$1${url}`],
    [/(<meta property="og:url" content=")[^"]*/, `$1${url}`],
    [/(<meta property="og:title" content=")[^"]*/, `$1${escapeAttr(title)}`],
    [/(<meta name="twitter:title" content=")[^"]*/, `$1${escapeAttr(title)}`],
    [/(name="description"\s+content=")[^"]*/, `$1${escapeAttr(description)}`],
    [/(property="og:description"\s+content=")[^"]*/, `$1${escapeAttr(description)}`],
    [/(name="twitter:description"\s+content=")[^"]*/, `$1${escapeAttr(description)}`],
  ]
  if (image) {
    replacements.push(
      [/(<meta property="og:image" content=")[^"]*/, `$1${escapeAttr(image)}`],
      [/(<meta name="twitter:image" content=")[^"]*/, `$1${escapeAttr(image)}`],
      // The site-wide image's size and alt text don't describe this one.
      [/\s*<meta property="og:image:(width|height)" content="[^"]*" \/>/g, ''],
      [/(property="og:image:alt"\s+content=")[^"]*/, `$1${escapeAttr(title)}`],
      [/(name="twitter:image:alt"\s+content=")[^"]*/, `$1${escapeAttr(title)}`],
    )
  }
  const out = replacements.reduce((current, [pattern, replacement]) => {
    if (!pattern.test(current)) throw new Error(`prerender: index.html has no match for ${pattern}`)
    pattern.lastIndex = 0
    return current.replace(pattern, replacement)
  }, html)
  const alternates = alternateLinks(path)
    .map(
      ({ hreflang, href }) =>
        `    <link rel="alternate" hreflang="${hreflang}" href="${href}" />\n`,
    )
    .join('')
  const jsonLd = structuredData
    ? `    <script type="application/ld+json">${escapeScript(JSON.stringify(structuredData))}</script>\n`
    : ''
  return out.replace('</head>', `${alternates}${jsonLd}  </head>`)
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
 * Writes every public page in every language into `distDir` (the browser
 * build), plus sitemap.xml. `rendererPath` is the SSR bundle's entry file.
 */
export async function prerender(
  distDir: string,
  rendererPath: string,
  localesDir: string,
  apiUrl: string | undefined,
) {
  // Without the list there are no project pages this deploy: their URLs fall
  // through to the 404 page until the next successful build.
  let projects: Project[] = []
  try {
    projects = await fetchProjects(apiUrl)
  } catch (error) {
    console.warn(`prerender: no project pages: ${error instanceof Error ? error.message : error}`)
  }

  const pages: Page[] = []
  for (const locale of LOCALES) {
    const dict = JSON.parse(
      await readFile(join(localesDir, `${locale}.json`), 'utf8'),
    ) as Dictionary
    pages.push(...sitePages(locale, dict), ...projectPages(projects, locale, dict))
    await mkdir(join(distDir, localizePath('/projects', locale).slice(1)), { recursive: true })
  }

  const { render } = (await import(pathToFileURL(rendererPath).href)) as { render: Render }

  const shell = await readFile(join(distDir, 'index.html'), 'utf8')
  if (!shell.includes('<div id="root"></div>'))
    throw new Error('prerender: no empty #root in index.html')

  let failures = 0
  for (const page of pages) {
    let html = setMeta(shell, page)
    try {
      const result = await withTimeout(render(page.url), TIMEOUT_MS)
      html = html
        .replace('<div id="root"></div>', `<div id="root">${result.html}</div>`)
        .replace(
          '</head>',
          `  <script>window.__PRERENDER_STATE__=${escapeScript(JSON.stringify(result.state))}</script>\n  </head>`,
        )
      console.log(
        `prerender: ${page.url} -> ${page.file} (${Math.round(result.html.length / 1024)} KB)`,
      )
    } catch (error) {
      failures++
      console.warn(
        `prerender: ${page.url} kept the app shell: ${error instanceof Error ? error.message : error}`,
      )
    }
    await writeFile(join(distDir, page.file), html)
  }

  if (failures)
    console.warn(`prerender: ${failures} of ${pages.length} pages fell back to the app shell`)

  await writeFile(
    join(distDir, 'sitemap.xml'),
    sitemap([...pages.map((page) => page.url), ...APP_PATHS]),
  )
}
