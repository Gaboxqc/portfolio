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
    // The cron writes a new check every 10 minutes; a tab left open should follow.
    refetchInterval: 60_000,
  })

  const checkNow = useMutation({
    mutationFn: checkDemosNow,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: demoKeys.status }),
  })

  return {
    demos: query.data ?? [],
    loading: query.isLoading,
    error: query.error?.message ?? null,
    checkNow,
  }
}
