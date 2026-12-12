import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { server } from '../../test/server'
import { makeAsset, makeFrames, makePage } from '../../test/fixtures'
import { createTestQueryClient, renderRoute } from '../../test/render'
import { resetJobArchiveForTests } from '../jobs/jobArchive'

const PRODUCT_ID = 'ast_00042'

function useFrameHandlers() {
  server.use(
    http.get('/api/products/:id/frames', ({ params }) =>
      params.id === PRODUCT_ID
        ? HttpResponse.json({ product_id: PRODUCT_ID, frames: makeFrames(PRODUCT_ID) })
        : HttpResponse.json({ error: { code: 'not_found', message: `Product ${params.id} not found.` } }, { status: 404 }),
    ),
    http.get('/api/assets/:id', ({ params }) =>
      params.id === PRODUCT_ID
        ? HttpResponse.json(makeAsset(42, { project: 'Harbour View' }))
        : HttpResponse.json({ error: { code: 'not_found', message: `Asset ${params.id} not found.` } }, { status: 404 }),
    ),
    http.get('/img/frames/:id/:file', () => new HttpResponse('png', { headers: { 'Content-Type': 'image/png' } })),
  )
}

describe('ProductPage', () => {
  beforeEach(() => {
    resetJobArchiveForTests()
    useFrameHandlers()
  })

  it('shows the product details already loaded by the catalog', async () => {
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(['assets', { query: '' }], { pages: [makePage(42, 1, 1, null)], pageParams: [null] })
    renderRoute(`/products/${PRODUCT_ID}`, queryClient)

    expect(await screen.findByRole('heading', { level: 1, name: 'Stella poster 0042' })).toBeInTheDocument()
    expect(screen.getByText('Nordic Loft')).toBeInTheDocument()
    expect(await screen.findByText('36 angles')).toBeInTheDocument()
  })

  it('does not fetch the product when the catalog already has it', async () => {
    let assetRequests = 0
    server.use(
      http.get('/api/assets/:id', () => {
        assetRequests += 1
        return HttpResponse.json(makeAsset(42))
      }),
    )
    const queryClient = createTestQueryClient()
    queryClient.setQueryData(['assets', { query: '' }], { pages: [makePage(42, 1, 1, null)], pageParams: [null] })
    renderRoute(`/products/${PRODUCT_ID}`, queryClient)

    expect(await screen.findByText('36 angles')).toBeInTheDocument()
    expect(assetRequests).toBe(0)
  })

  it('fetches the product details when opened from a deep link', async () => {
    renderRoute(`/products/${PRODUCT_ID}`)
    expect(await screen.findByRole('heading', { level: 1, name: 'Stella poster 0042' })).toBeInTheDocument()
    expect(screen.getByText('Harbour View')).toBeInTheDocument()
    expect(screen.getByText('Approved')).toBeInTheDocument()
    expect(await screen.findByText('36 angles')).toBeInTheDocument()
  })

  it('falls back to the product id when the product details cannot be loaded', async () => {
    server.use(
      http.get('/api/assets/:id', () =>
        HttpResponse.json({ error: { code: 'internal_error', message: 'Internal server error.' } }, { status: 500 }),
      ),
    )
    renderRoute(`/products/${PRODUCT_ID}`)
    expect(await screen.findByText('36 angles')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: `Product ${PRODUCT_ID}` })).toBeInTheDocument()
    expect(screen.queryByText('Collection')).not.toBeInTheDocument()
  })

  it('rotates through every angle with the slider', async () => {
    renderRoute(`/products/${PRODUCT_ID}`)
    const slider = await screen.findByRole('slider', { name: 'Rotation angle' })
    await waitFor(() => expect(slider).toBeEnabled())

    fireEvent.change(slider, { target: { value: '35' } })
    expect(slider).toHaveAttribute('aria-valuetext', '350°')
    expect(screen.getByRole('img', { name: /rotated 350°/ })).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '9' } })
    expect(screen.getByRole('img', { name: /rotated 90°/ })).toBeInTheDocument()
  })

  it('shows a not-found message for an unknown product', async () => {
    renderRoute('/products/ast_99999')
    expect(await screen.findByRole('heading', { name: 'Product not found' })).toBeInTheDocument()
  })

  it('disables the job button until the backend acknowledges, then confirms and links to the jobs page', async () => {
    let body: unknown
    server.use(
      http.post('/api/jobs', async ({ request }) => {
        body = await request.json()
        await delay(50)
        return HttpResponse.json({ job_id: 'job_abc123' }, { status: 202 })
      }),
      http.get('/api/jobs', () => HttpResponse.json({ items: [] })),
    )
    const user = userEvent.setup()
    renderRoute(`/products/${PRODUCT_ID}`)

    await screen.findByRole('heading', { level: 1, name: 'Stella poster 0042' })
    await user.click(await screen.findByRole('button', { name: 'Start export job' }))
    expect(screen.getByRole('button', { name: /sending request/i })).toBeDisabled()

    const status = await screen.findByText(/request accepted/i)
    expect(status.closest('[role="status"]')).toHaveTextContent('Job job_abc123 is queued.')
    expect(screen.getByRole('button', { name: 'Start export job' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'View job status' })).toHaveAttribute('href', '/jobs')
    expect(body).toEqual({ label: '360° render export · Stella poster 0042' })
    expect(JSON.parse(localStorage.getItem('oak-atlas:jobs:v1') ?? '{}')).toHaveProperty('job_abc123')
  })

  it('shows the backend error when the job cannot be started', async () => {
    server.use(
      http.post('/api/jobs', () =>
        HttpResponse.json({ error: { code: 'rate_limited', message: 'Too many' } }, { status: 429, headers: { 'Retry-After': '3' } }),
      ),
    )
    const user = userEvent.setup()
    renderRoute(`/products/${PRODUCT_ID}`)

    await user.click(await screen.findByRole('button', { name: 'Start export job' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not be started.*too many requests/i)
    expect(screen.getByRole('button', { name: 'Start export job' })).toBeEnabled()
  })
})
