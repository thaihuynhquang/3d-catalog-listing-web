import { useEffect, useMemo, useRef } from 'react'
import { useWindowVirtualizer } from '@tanstack/react-virtual'
import type { Asset } from '../../lib/types'
import { chunkIntoRows } from './gridLayout'
import { useGridLayout } from './useGridLayout'
import { useHistoryScrollOffset } from './useHistoryScrollOffset'
import { ProductCard, ProductCardSkeleton } from './ProductCard'

const OVERSCAN_ROWS = 3
const PREFETCH_ROWS = 4
const HIGH_PRIORITY_IMAGES = 2

type CatalogGridProps = {
  items: Asset[]
  total: number
  hasNextPage: boolean
  isFetchingNextPage: boolean
  nextPageFailed: boolean
  onLoadMore: () => void
}

export function CatalogGrid({ items, total, hasNextPage, isFetchingNextPage, nextPageFailed, onLoadMore }: CatalogGridProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const { columns, gap, rowHeight, offsetTop } = useGridLayout(listRef)
  const rows = useMemo(() => chunkIntoRows(items, columns), [items, columns])
  const showLoaderRow = hasNextPage && !nextPageFailed
  const rowCount = rows.length + (showLoaderRow ? 1 : 0)
  const restoredOffset = useHistoryScrollOffset()

  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: () => rowHeight,
    overscan: OVERSCAN_ROWS,
    scrollMargin: offsetTop,
    initialOffset: restoredOffset,
  })

  useEffect(() => {
    virtualizer.measure()
  }, [virtualizer, rowHeight])

  const virtualRows = virtualizer.getVirtualItems()
  const lastVisibleRow = virtualRows.at(-1)?.index ?? -1

  useEffect(() => {
    if (!hasNextPage || isFetchingNextPage || nextPageFailed) return
    if (lastVisibleRow >= rows.length - PREFETCH_ROWS) onLoadMore()
  }, [lastVisibleRow, rows.length, hasNextPage, isFetchingNextPage, nextPageFailed, onLoadMore])

  return (
    <div
      ref={listRef}
      role="list"
      aria-label="Products"
      className="catalog-grid"
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualRows.map((virtualRow) => {
        const row = rows[virtualRow.index]
        return (
          <div
            key={virtualRow.key}
            role="none"
            className="catalog-grid__row"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gap,
              height: rowHeight - gap,
              transform: `translateY(${virtualRow.start - virtualizer.options.scrollMargin}px)`,
            }}
          >
            {row
              ? row.map((asset, column) => {
                  const index = virtualRow.index * columns + column
                  return (
                    <ProductCard
                      key={asset.id}
                      asset={asset}
                      position={index + 1}
                      setSize={total}
                      priority={index < HIGH_PRIORITY_IMAGES ? 'high' : virtualRow.index === 0 ? 'eager' : 'lazy'}
                    />
                  )
                })
              : Array.from({ length: columns }, (_, column) => <ProductCardSkeleton key={column} />)}
          </div>
        )
      })}
    </div>
  )
}
