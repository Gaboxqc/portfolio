import { prerender } from 'react-dom/static'
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router'
import { dehydrate, type DehydratedState, type QueryClient } from '@tanstack/react-query'

import AppProviders from './AppProviders'
import createQueryClient from './queryClient'
import routes from './routes'

/**
 * Build-time renderer, run by scripts/prerender.mjs after `vite build --ssr`.
 * Never shipped to the browser.
 */

const ORIGIN = 'https://www.gabrielmayorga.dev'

// Data fetching happens in effects, which never run on the server. Instead:
// render once, which registers every query the page uses in the cache, fetch
// those, and render again with the data. A page whose queries depend on other
// queries' results would need another round, hence the loop.
const MAX_ROUNDS = 3

const renderOnce = async (url: string, queryClient: QueryClient) => {
  const handler = createStaticHandler(routes)
  const context = await handler.query(new Request(`${ORIGIN}${url}`))
  if (context instanceof Response) throw new Error(`${url} answered with a redirect`)

  const router = createStaticRouter(handler.dataRoutes, context)
  const { prelude } = await prerender(
    <AppProviders queryClient={queryClient}>
      <StaticRouterProvider router={router} context={context} hydrate={false} />
    </AppProviders>,
    // React splits large Suspense boundaries into hidden chunks that inline
    // scripts reveal later, which leaves the content invisible without
    // JavaScript. A static file arrives whole anyway, so keep it in place.
    { progressiveChunkSize: Number.POSITIVE_INFINITY },
  )
  return new Response(prelude).text()
}

export async function render(url: string): Promise<{ html: string; state: DehydratedState }> {
  const queryClient = createQueryClient()

  try {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const html = await renderOnce(url, queryClient)
      const missing = queryClient
        .getQueryCache()
        .getAll()
        .filter((query) => query.state.data === undefined)

      if (missing.length === 0) return { html, state: dehydrate(queryClient) }

      // Wait for every request to settle (a query still retrying when the
      // cache is cleared would start a fresh timer afterwards), then let a
      // failed one fail the page, so it falls back to the plain app shell
      // rather than publishing an error message as content.
      const results = await Promise.allSettled(missing.map((query) => query.fetch()))
      const failed = results.find((result) => result.status === 'rejected')
      if (failed) throw failed.reason
    }

    throw new Error(`${url} still had queries without data after ${MAX_ROUNDS} rounds`)
  } finally {
    // Each cached query holds a 30-minute garbage-collection timer, which
    // would keep the build process alive long after the pages are written.
    queryClient.clear()
  }
}
