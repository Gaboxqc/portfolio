import type { ReactNode } from 'react'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { MotionConfig } from 'framer-motion'

interface AppProvidersProps {
  queryClient: QueryClient
  children: ReactNode
}

/**
 * Everything around the router that the browser and the pre-renderer share.
 * Both must render the same markup, or React cannot take over the
 * pre-rendered HTML in place.
 */
const AppProviders = ({ queryClient, children }: AppProvidersProps) => (
  <QueryClientProvider client={queryClient}>
    {/* reducedMotion="user" makes every framer-motion transform and layout
        animation respect the OS "reduce motion" setting. Opacity fades are
        kept, since they do not cause motion sickness. */}
    <MotionConfig reducedMotion='user'>{children}</MotionConfig>

    <div
      aria-hidden='true'
      className='bg-glow bg-glow-a fixed bottom-0 -z-10 h-150 w-150 rounded-full bg-[#00D4FF] blur-[120px]'
    />
    <div
      aria-hidden='true'
      className='bg-glow bg-glow-b fixed top-0 right-0 -z-10 h-150 w-150 rounded-full bg-[#5B8DEF] blur-[120px]'
    />
  </QueryClientProvider>
)

export default AppProviders
