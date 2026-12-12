import { memo } from 'react'
import { Link } from '@tanstack/react-router'
import { resolveUrl } from '../../lib/api'
import type { Asset } from '../../lib/types'
import { StatusBadge } from '../../components/StatusBadge'

type ProductCardProps = {
  asset: Asset
  position: number
  setSize: number
  priority: 'high' | 'eager' | 'lazy'
}

export const ProductCard = memo(function ProductCard({ asset, position, setSize, priority }: ProductCardProps) {
  return (
    <div role="listitem" aria-posinset={position} aria-setsize={setSize} className="product-card">
      <Link to="/products/$productId" params={{ productId: asset.id }} state={{ asset }} className="product-card__link">
        <div className="product-card__media">
          <img
            src={resolveUrl(asset.url)}
            alt=""
            width={asset.width}
            height={asset.height}
            loading={priority === 'lazy' ? 'lazy' : 'eager'}
            fetchPriority={priority === 'high' ? 'high' : undefined}
            decoding="async"
            draggable={false}
          />
        </div>
        <div className="product-card__info">
          <h2 className="product-card__name">{asset.name}</h2>
          <p className="product-card__meta">
            <span className="product-card__project">{asset.project}</span>
            <StatusBadge status={asset.status} />
          </p>
        </div>
      </Link>
    </div>
  )
})

export function ProductCardSkeleton() {
  return (
    <div className="product-card product-card--skeleton" aria-hidden="true">
      <div className="product-card__media" />
      <div className="product-card__info">
        <span className="skeleton-line" />
        <span className="skeleton-line skeleton-line--short" />
      </div>
    </div>
  )
}
