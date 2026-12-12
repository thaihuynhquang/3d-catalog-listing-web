import { queryOptions } from '@tanstack/react-query'
import { apiRequest } from '../../lib/api'
import type { Asset, ProductFrames } from '../../lib/types'

export function assetQueryOptions(productId: string) {
  return queryOptions({
    queryKey: ['asset', productId] as const,
    queryFn: ({ signal }) => apiRequest<Asset>(`/api/assets/${encodeURIComponent(productId)}`, { signal }),
    staleTime: Infinity,
  })
}

export function framesQueryOptions(productId: string) {
  return queryOptions({
    queryKey: ['frames', productId] as const,
    queryFn: ({ signal }) => apiRequest<ProductFrames>(`/api/products/${encodeURIComponent(productId)}/frames`, { signal }),
    staleTime: Infinity,
  })
}
