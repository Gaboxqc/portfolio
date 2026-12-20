import { QueryClient } from '@tanstack/react-query'

/**
 * A fresh client per call: the browser makes one, and the pre-renderer makes
 * one per page so no data leaks from one page's HTML into another's.
 */
const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // Portfolio content changes rarely; avoid refetching it on every
        // navigation or tab focus.
        staleTime: 5 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: 2,
      },
    },
  })

export default createQueryClient
