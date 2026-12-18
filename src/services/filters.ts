import { api } from './api'
import type { FilterOption } from '../types'

// The API pages lookup lists (10 items by default); ask for all of them so no
// tag silently drops off the filters.
export const getFilterOptions = (endpoint: string, signal?: AbortSignal): Promise<FilterOption[]> =>
  api.get<FilterOption[]>(`/${endpoint}?limit=100`, { signal }).then((res) => res.data)
