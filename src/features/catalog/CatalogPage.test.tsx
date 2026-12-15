import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../../test/server'
import { makePage } from '../../test/fixtures'
import { renderRoute } from '../../test/render'

function productNames() {
  return within(screen.getByRole('list', { name: 'Products' }))
    .getAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent)
}

describe('CatalogPage', () => {
  it('shows the total and the first products, each linking to its detail page', async () => {
    server.use(
      http.get('/api/assets', ({ request }) =>
        HttpResponse.json(
          new URL(request.url).searchParams.get('cursor') ? makePage(12, 12, 10000, 'c2') : makePage(0, 12, 10000, 'c1'),
        ),
      ),
    )
    renderRoute('/')

    expect(await screen.findByText('10,000 products')).toBeInTheDocument()
    expect(productNames().length).toBeGreaterThanOrEqual(10)
    const link = screen.getByRole('link', { name: /Stella poster 0003/ })
    expect(link).toHaveAttribute('href', '/products/ast_00003')
  })

  it('lazy-loads images outside the first row and prioritises the first images', async () => {
    server.use(http.get('/api/assets', () => HttpResponse.json(makePage(0, 12, 12, null))))
    const { container } = renderRoute('/')
    await screen.findByText('12 products')

    const images = Array.from(container.querySelectorAll('.product-card img'))
    expect(images[0]).toHaveAttribute('fetchpriority', 'high')
    expect(images[0]).toHaveAttribute('loading', 'eager')
    expect(images.at(-1)).toHaveAttribute('loading', 'lazy')
    expect(images.at(-1)).not.toHaveAttribute('fetchpriority')
  })

  it('loads the next page with the cursor when the end of the list comes into view', async () => {
    const cursors: (string | null)[] = []
    server.use(
      http.get('/api/assets', ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')
        cursors.push(cursor)
        return HttpResponse.json(cursor === 'c1' ? makePage(5, 5, 10, null) : makePage(0, 5, 10, 'c1'))
      }),
    )
    renderRoute('/')

    expect(await screen.findByText('Stella poster 0009')).toBeInTheDocument()
    expect(cursors).toEqual([null, 'c1'])
    expect(screen.getByText(/reached the end/)).toBeInTheDocument()
  })

  it('searches by name after the user stops typing and restarts without a cursor', async () => {
    const queries: (string | null)[] = []
    server.use(
      http.get('/api/assets', ({ request }) => {
        const params = new URL(request.url).searchParams
        queries.push(params.get('q'))
        return HttpResponse.json(params.get('q') ? makePage(42, 1, 1, null) : makePage(0, 12, 12, null))
      }),
    )
    const user = userEvent.setup()
    const { router } = renderRoute('/')
    await screen.findByText('12 products')

    await user.type(screen.getByRole('searchbox', { name: /search products/i }), 'poster 0042')

    expect(await screen.findByText('1 products match “poster 0042”')).toBeInTheDocument()
    expect(queries).toEqual([null, 'poster 0042'])
    expect(router.state.location.searchStr).toBe('?q=poster+0042')
  })

  it('reads the search from the URL on load', async () => {
    server.use(http.get('/api/assets', () => HttpResponse.json(makePage(42, 1, 1, null))))
    renderRoute('/?q=0042')

    expect(await screen.findByRole('searchbox')).toHaveValue('0042')
    expect(await screen.findByText('1 products match “0042”')).toBeInTheDocument()
  })

  it('shows an empty state that clears the search', async () => {
    server.use(
      http.get('/api/assets', ({ request }) =>
        HttpResponse.json(
          new URL(request.url).searchParams.get('q') ? makePage(0, 0, 0, null) : makePage(0, 3, 3, null),
        ),
      ),
    )
    const user = userEvent.setup()
    renderRoute('/?q=zzz')

    await user.click(await screen.findByRole('button', { name: 'Clear search' }))
    expect(await screen.findByText('3 products')).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toHaveValue('')
  })

  it('shows an error with a retry button when the catalog fails to load', async () => {
    let calls = 0
    server.use(
      http.get('/api/assets', () => {
        calls += 1
        return calls === 1
          ? HttpResponse.json({ error: { code: 'internal_error', message: 'Internal server error.' } }, { status: 500 })
          : HttpResponse.json(makePage(0, 2, 2, null))
      }),
    )
    const user = userEvent.setup()
    renderRoute('/')

    expect(await screen.findByRole('alert')).toHaveTextContent('Internal server error.')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.getByText('2 products')).toBeInTheDocument())
  })
})
