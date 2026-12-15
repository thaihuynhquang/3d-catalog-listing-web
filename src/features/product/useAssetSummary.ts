import { useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useLocation } from '@tanstack/react-router'
import type { Asset, AssetPage } from '../../lib/types'
import { assetQueryOptions } from './api'

function isAsset(value: unknown, productId: string): value is Asset {
  return typeof value === 'object' && value !== null && (value as Asset).id === productId
}

function useCachedAsset(productId: string): Asset | undefined {
  const fromState = useLocation({ select: (location) => location.state.asset })
  const queryClient = useQueryClient()

  if (isAsset(fromState, productId)) return fromState

  for (const [, data] of queryClient.getQueriesData<InfiniteData<AssetPage>>({ queryKey: ['assets'] })) {
    for (const page of data?.pages ?? []) {
      const match = page.items.find((asset) => asset.id === productId)
      if (match) return match
    }
  }
  return undefined
}

export function useAssetSummary(productId: string): Asset | undefined {
  const cached = useCachedAsset(productId)
  const fetched = useQuery({ ...assetQueryOptions(productId), enabled: cached === undefined })
  return cached ?? fetched.data
}
