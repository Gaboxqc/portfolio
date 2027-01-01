import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { checkDemosNow, fetchDemoStatus } from '../../services/admin/demos'
import type { DemoStatus } from '../../types'

export const demoKeys = {
  status: ['admin', 'demos'] as const,
}

export const useDemoStatus = () => {
  const queryClient = useQueryClient()

  const query = useQuery<DemoStatus[], Error>({
    queryKey: demoKeys.status,
    queryFn: fetchDemoStatus,
    // The cron writes a new check every hour; a tab left open should follow.
    refetchInterval: 5 * 60_000,
  })

  const checkNow = useMutation({
    mutationFn: checkDemosNow,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: demoKeys.status }),
  })

  return {
    demos: query.data ?? [],
    loading: query.isLoading,
    error: query.error?.message ?? null,
    /** When the list was last fetched, as the "now" to judge staleness by. */
    fetchedAt: query.dataUpdatedAt,
    checkNow,
  }
}
