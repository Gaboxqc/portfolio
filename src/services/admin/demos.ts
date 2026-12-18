import { adminApi } from '../adminApi'
import type { DemoCheck, DemoStatus } from '../../types'

/** Every project with a live link, and its checks from the last day. */
export const fetchDemoStatus = (): Promise<DemoStatus[]> =>
  adminApi.get<DemoStatus[]>('/portfolio/demos').then((res) => res.data)

/** Ping every live link now. The API gives each one up to 30 seconds. */
export const checkDemosNow = (): Promise<DemoCheck[]> =>
  adminApi.post<DemoCheck[]>('/portfolio/demos/check').then((res) => res.data)
