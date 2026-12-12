import { useCallback, useEffect, useRef } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useInfiniteQuery } from '@tanstack/react-query'
import { errorMessage } from '../../lib/api'
import { assetsQueryOptions } from './api'
import { CatalogGrid } from './CatalogGrid'
import { ProductCardSkeleton } from './ProductCard'
import { SearchBar } from './SearchBar'
import './catalog.css'

const numberFormat = new Intl.NumberFormat('en-US')

export function CatalogPage() {
  const search = useSearch({ from: '/' })
  const navigate = useNavigate({ from: '/' })
  const query = search.q?.trim() ?? ''
  const catalog = useInfiniteQuery(assetsQueryOptions(query))
  const { fetchNextPage } = catalog

  const items = catalog.data?.pages.flatMap((page) => page.items) ?? []
  const total = catalog.data?.pages[0]?.total ?? 0

  const setQuery = useCallback(
    (next: string) => {
      void navigate({ search: { q: next || undefined }, replace: true })
    },
    [navigate],
  )

  const previousQuery = useRef(query)
  useEffect(() => {
    if (previousQuery.current === query) return
    previousQuery.current = query
    window.scrollTo({ top: 0 })
  }, [query])

  const loadMore = useCallback(() => {
    void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage])

  const isSearching = catalog.isPlaceholderData && catalog.isFetching

  return (
    <div className="catalog-page">
      <div className="catalog-page__toolbar">
        <div className="catalog-page__heading">
          <h1>Furniture catalog</h1>
          <p role="status" className="catalog-page__count">
            {catalog.isPending
              ? 'Loading products…'
              : catalog.isError && !catalog.data
                ? ''
                : query
                  ? `${numberFormat.format(total)} products match “${query}”`
                  : `${numberFormat.format(total)} products`}
          </p>
        </div>
        <SearchBar query={query} onQueryChange={setQuery} />
      </div>

      {catalog.isError && !catalog.data ? (
        <div className="catalog-page__message" role="alert">
          <p>We couldn’t load the catalog. {errorMessage(catalog.error)}</p>
          <button type="button" className="button" onClick={() => void catalog.refetch()}>
            Try again
          </button>
        </div>
      ) : catalog.isPending ? (
        <CatalogSkeleton />
      ) : items.length === 0 ? (
        <div className="catalog-page__message">
          <p>No products match “{query}”.</p>
          <button type="button" className="button button--secondary" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      ) : (
        <div className={isSearching ? 'catalog-page__results is-stale' : 'catalog-page__results'}>
          <CatalogGrid
            items={items}
            total={total}
            hasNextPage={catalog.hasNextPage}
            isFetchingNextPage={catalog.isFetchingNextPage}
            nextPageFailed={catalog.isFetchNextPageError}
            onLoadMore={loadMore}
          />
          {catalog.isFetchNextPageError ? (
            <div className="catalog-page__message" role="alert">
              <p>Couldn’t load more products. {errorMessage(catalog.error)}</p>
              <button type="button" className="button" onClick={loadMore}>
                Retry
              </button>
            </div>
          ) : !catalog.hasNextPage ? (
            <p className="catalog-page__end">You’ve reached the end · {numberFormat.format(items.length)} products</p>
          ) : null}
        </div>
      )}
    </div>
  )
}

const SKELETON_CARDS = 12

function CatalogSkeleton() {
  return (
    <div className="catalog-skeleton" aria-hidden="true">
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  )
}
