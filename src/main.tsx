import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { hydrate } from '@tanstack/react-query'
import './styles/index.css'
import App from './App'
import createQueryClient from './queryClient'

const queryClient = createQueryClient()

// Pages pre-rendered at build time (see scripts/prerender.mjs) ship the API
// data their HTML was made from. Seeding the cache with it means the first
// render matches the HTML, so React can take it over instead of redrawing.
const prerenderState = window.__PRERENDER_STATE__
if (prerenderState) hydrate(queryClient, prerenderState)

const container = document.getElementById('root')!
const app = (
  <StrictMode>
    <App queryClient={queryClient} />
  </StrictMode>
)

if (prerenderState && container.hasChildNodes()) {
  hydrateRoot(container, app)
} else {
  createRoot(container).render(app)
}
