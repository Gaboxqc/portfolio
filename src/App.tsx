import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import type { QueryClient } from '@tanstack/react-query'

import AppProviders from './AppProviders'
import routes from './routes'

const router = createBrowserRouter(routes)

interface AppProps {
  queryClient: QueryClient
}

function App({ queryClient }: AppProps) {
  return (
    <>
      <AppProviders queryClient={queryClient}>
        <RouterProvider router={router} />
      </AppProviders>

      <Analytics />
      <SpeedInsights />
    </>
  )
}

export default App
