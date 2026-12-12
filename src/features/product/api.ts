import { queryOptions } from '@tanstack/react-query'
import { apiRequest } from '../../lib/api'
import type { ProductFrames } from '../../lib/types'

export function framesQueryOptions(productId: string) {
  return queryOptions({
    queryKey: ['frames', productId] as const,
    queryFn: ({ signal }) => apiRequest<ProductFrames>(`/api/products/${encodeURIComponent(productId)}/frames`, { signal }),
    staleTime: Infinity,
  })
}
