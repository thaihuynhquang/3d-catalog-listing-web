import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { ApiError, errorMessage } from '../../lib/api'
import { StatusBadge } from '../../components/StatusBadge'
import { framesQueryOptions } from './api'
import { StartJobButton } from './StartJobButton'
import { useAssetSummary } from './useAssetSummary'
import { Viewer360 } from './Viewer360'
import './product.css'

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' })

export function ProductPage() {
  const { productId } = useParams({ from: '/products/$productId' })
  const asset = useAssetSummary(productId)
  const frames = useQuery(framesQueryOptions(productId))
  const productName = asset?.name ?? `Product ${productId}`

  if (frames.error instanceof ApiError && frames.error.status === 404) {
    return (
      <div className="page-message" role="alert">
        <h1>Product not found</h1>
        <p>We couldn’t find product {productId}.</p>
        <Link to="/" className="button">
          Back to catalog
        </Link>
      </div>
    )
  }

  return (
    <article className="product-page">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol>
          <li>
            <Link to="/">Catalog</Link>
          </li>
          <li aria-current="page">{productName}</li>
        </ol>
      </nav>

      <div className="product-page__layout">
        <div className="product-page__viewer">
          {frames.data ? (
            <Viewer360 frames={frames.data.frames} productName={productName} />
          ) : frames.isError ? (
            <div className="viewer-placeholder" role="alert">
              <p>The 360° view could not be loaded. {errorMessage(frames.error)}</p>
              <button type="button" className="button" onClick={() => void frames.refetch()}>
                Try again
              </button>
            </div>
          ) : (
            <div className="viewer-placeholder" aria-busy="true">
              <span className="spinner" aria-hidden="true" />
              <span className="visually-hidden">Loading 360° view</span>
            </div>
          )}
        </div>

        <div className="product-page__details">
          <h1>{productName}</h1>
          <dl className="product-facts">
            <div>
              <dt>Product ID</dt>
              <dd>
                <code>{productId}</code>
              </dd>
            </div>
            {asset ? (
              <>
                <div>
                  <dt>Collection</dt>
                  <dd>{asset.project}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    <StatusBadge status={asset.status} />
                  </dd>
                </div>
                <div>
                  <dt>Added</dt>
                  <dd>
                    <time dateTime={asset.created_at}>{dateFormat.format(new Date(asset.created_at))}</time>
                  </dd>
                </div>
              </>
            ) : null}
            {frames.data ? (
              <div>
                <dt>360° view</dt>
                <dd>{frames.data.frames.length} angles</dd>
              </div>
            ) : null}
          </dl>
          <StartJobButton productId={productId} productName={productName} />
        </div>
      </div>
    </article>
  )
}
