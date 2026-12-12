import { http, HttpResponse } from 'msw'
import { server } from '../test/server'
import { ApiError, apiRequest, errorMessage } from './api'
import { retryDelay, shouldRetry } from './queryClient'

describe('apiRequest', () => {
  it('returns the JSON body of a successful response', async () => {
    server.use(http.get('/api/thing', () => HttpResponse.json({ ok: true })))
    await expect(apiRequest('/api/thing')).resolves.toEqual({ ok: true })
  })

  it('sends a JSON body on POST', async () => {
    let received: unknown
    server.use(
      http.post('/api/thing', async ({ request }) => {
        received = await request.json()
        return HttpResponse.json({ id: 1 }, { status: 202 })
      }),
    )
    await apiRequest('/api/thing', { method: 'POST', body: { label: 'x' } })
    expect(received).toEqual({ label: 'x' })
  })

  it('turns the shared error format into an ApiError with the Retry-After delay', async () => {
    server.use(
      http.get('/api/thing', () =>
        HttpResponse.json(
          { error: { code: 'rate_limited', message: 'Too many requests' } },
          { status: 429, headers: { 'Retry-After': '7' } },
        ),
      ),
    )
    const error = await apiRequest('/api/thing').catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 429, code: 'rate_limited', retryAfterMs: 7000 })
  })

  it('falls back to a generic error when the body is not the shared format', async () => {
    server.use(http.get('/api/thing', () => new HttpResponse('oops', { status: 502, statusText: 'Bad Gateway' })))
    await expect(apiRequest('/api/thing')).rejects.toMatchObject({ status: 502, code: 'http_error' })
  })
})

describe('retry policy', () => {
  it('retries rate limits, server errors and network errors, but not client errors', () => {
    expect(shouldRetry(0, new ApiError(429, 'rate_limited', ''))).toBe(true)
    expect(shouldRetry(0, new ApiError(503, 'http_error', ''))).toBe(true)
    expect(shouldRetry(0, new TypeError('Failed to fetch'))).toBe(true)
    expect(shouldRetry(0, new ApiError(404, 'not_found', ''))).toBe(false)
    expect(shouldRetry(3, new ApiError(429, 'rate_limited', ''))).toBe(false)
  })

  it('waits for Retry-After when the server sends it, else backs off exponentially', () => {
    expect(retryDelay(0, new ApiError(429, 'rate_limited', '', 4000))).toBe(4000)
    expect(retryDelay(1, new Error('x'))).toBe(2000)
    expect(retryDelay(10, new Error('x'))).toBe(8000)
  })

  it('gives a friendly message for rate limits', () => {
    expect(errorMessage(new ApiError(429, 'rate_limited', 'raw'))).toMatch(/too many requests/i)
    expect(errorMessage(new ApiError(404, 'not_found', 'Product ast_1 not found.'))).toBe('Product ast_1 not found.')
  })
})
