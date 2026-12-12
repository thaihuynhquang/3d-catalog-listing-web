import { useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useLocation } from 'react-router'
import type { Asset, AssetPage } from '../../lib/types'

function isAsset(value: unknown, productId: string): value is Asset {
  return typeof value === 'object' && value !== null && (value as Asset).id === productId
}

export function useAssetSummary(productId: string): Asset | undefined {
  const location = useLocation()
  const queryClient = useQueryClient()

  const fromState = (location.state as { asset?: unknown } | null)?.asset
  if (isAsset(fromState, productId)) return fromState

  for (const [, data] of queryClient.getQueriesData<InfiniteData<AssetPage>>({ queryKey: ['assets'] })) {
    for (const page of data?.pages ?? []) {
      const match = page.items.find((asset) => asset.id === productId)
      if (match) return match
    }
  }
  return undefined
}
