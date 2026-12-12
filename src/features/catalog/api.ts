import { infiniteQueryOptions, keepPreviousData } from '@tanstack/react-query'
import { apiRequest } from '../../lib/api'
import type { AssetPage } from '../../lib/types'

export const PAGE_SIZE = 100

type FetchAssetPageParams = {
  query: string
  cursor: string | null
  signal?: AbortSignal
}

export function fetchAssetPage({ query, cursor, signal }: FetchAssetPageParams): Promise<AssetPage> {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE) })
  if (query) params.set('q', query)
  if (cursor) params.set('cursor', cursor)
  return apiRequest<AssetPage>(`/api/assets?${params}`, { signal })
}

export function assetsQueryOptions(query: string) {
  return infiniteQueryOptions({
    queryKey: ['assets', { query }] as const,
    queryFn: ({ pageParam, signal }) => fetchAssetPage({ query, cursor: pageParam, signal }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.next_cursor,
    placeholderData: keepPreviousData,
  })
}
