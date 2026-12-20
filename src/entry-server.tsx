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

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const html = await renderOnce(url, queryClient)
    const missing = queryClient
      .getQueryCache()
      .getAll()
      .filter((query) => query.state.data === undefined)

    if (missing.length === 0) return { html, state: dehydrate(queryClient) }

    // Let a failed request fail the page, so the script falls back to the
    // plain app shell rather than publishing an error message as content.
    await Promise.all(missing.map((query) => query.fetch()))
  }

  throw new Error(`${url} still had queries without data after ${MAX_ROUNDS} rounds`)
}
