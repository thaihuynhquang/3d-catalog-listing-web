import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { server } from '../../test/server'
import { makeJob } from '../../test/fixtures'
import { renderRoute } from '../../test/render'
import { resetJobsApiForTests } from './api'
import { recordJobs, resetJobArchiveForTests } from './jobArchive'

function rowFor(name: RegExp) {
  return screen.getByRole('heading', { name }).closest('li') as HTMLElement
}

describe('JobsPage', () => {
  beforeEach(() => {
    resetJobArchiveForTests()
    resetJobsApiForTests()
  })

  it('shows each job with its state and progress', async () => {
    server.use(
      http.get('/api/jobs', () =>
        HttpResponse.json({
          items: [
            makeJob({ job_id: 'job_1', status: 'queued', progress: 0, label: 'Queued job' }),
            makeJob({ job_id: 'job_2', status: 'running', progress: 42, label: 'Running job' }),
            makeJob({ job_id: 'job_3', status: 'done', progress: 100, label: 'Done job' }),
            makeJob({ job_id: 'job_4', status: 'cancelled', progress: 10, label: 'Cancelled job' }),
          ],
        }),
      ),
    )
    renderRoute('/jobs')

    await screen.findByRole('heading', { name: 'Running job' })
    expect(within(rowFor(/Queued job/)).getByText('Queued')).toBeInTheDocument()
    expect(within(rowFor(/Running job/)).getByText('In progress')).toBeInTheDocument()
    expect(within(rowFor(/Running job/)).getByRole('progressbar', { name: /Running job/ })).toHaveAttribute('value', '42')
    expect(within(rowFor(/Done job/)).getByText('Completed')).toBeInTheDocument()
    expect(within(rowFor(/Cancelled job/)).getByText('Cancelled')).toBeInTheDocument()
    expect(within(rowFor(/Done job/)).queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
    expect(within(rowFor(/Running job/)).getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
  })

  it('keeps polling while a job is active and updates its progress', async () => {
    let progress = 10
    server.use(
      http.get('/api/jobs', () => {
        progress += 30
        return HttpResponse.json({ items: [makeJob({ status: 'running', progress, label: 'Export' })] })
      }),
    )
    renderRoute('/jobs')

    const bar = await screen.findByRole('progressbar', { name: /Export/ })
    await waitFor(() => expect(Number(bar.getAttribute('value'))).toBeGreaterThanOrEqual(70), { timeout: 4000 })
  })

  it('keeps finished jobs on screen after the server forgets them', async () => {
    recordJobs([{ ...makeJob({ job_id: 'job_old', status: 'done', progress: 100, label: 'Old export' }), recordedAt: 0 }])
    server.use(http.get('/api/jobs', () => HttpResponse.json({ items: [] })))
    renderRoute('/jobs')

    expect(await screen.findByText(/removed from the server after completion/i)).toBeInTheDocument()
    expect(within(rowFor(/Old export/)).getByText('Completed')).toBeInTheDocument()
  })

  it('disables cancel while the request is in flight and confirms the cancellation', async () => {
    let cancelled = false
    server.use(
      http.get('/api/jobs', () =>
        HttpResponse.json({
          items: [makeJob({ status: cancelled ? 'cancelled' : 'running', progress: 35, label: 'Export' })],
        }),
      ),
      http.post('/api/jobs/:id/cancel', async () => {
        await delay(50)
        cancelled = true
        return HttpResponse.json(makeJob({ status: 'cancelled', progress: 35, label: null }))
      }),
    )
    const user = userEvent.setup()
    renderRoute('/jobs')

    await user.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('button', { name: 'Cancelling…' })).toBeDisabled()
    expect(screen.getByText('Sending cancellation request…')).toBeInTheDocument()

    expect(await screen.findByText('Cancellation received. The job stopped at 35%.')).toBeInTheDocument()
    expect(within(rowFor(/Export/)).getByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument()
  })

  it('explains when a job finished before the cancellation arrived', async () => {
    server.use(
      http.get('/api/jobs', () => HttpResponse.json({ items: [makeJob({ status: 'running', progress: 99 })] })),
      http.post('/api/jobs/:id/cancel', () =>
        HttpResponse.json({ error: { code: 'conflict', message: 'already done' } }, { status: 409 }),
      ),
    )
    const user = userEvent.setup()
    renderRoute('/jobs')

    await user.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(await screen.findByText(/already finished, so it was not cancelled/)).toBeInTheDocument()
  })

  it('reads each tracked job by id when the backend has no list endpoint', async () => {
    recordJobs([
      { ...makeJob({ job_id: 'job_live', status: 'queued', label: 'Live export' }), recordedAt: Date.now() },
      { ...makeJob({ job_id: 'job_gone', status: 'running', progress: 20, label: 'Gone export' }), recordedAt: Date.now() },
    ])
    server.use(
      http.get('/api/jobs', () =>
        HttpResponse.json({ error: { code: 'method_not_allowed', message: 'Method Not Allowed' } }, { status: 405 }),
      ),
      http.get('/api/jobs/:id', ({ params }) =>
        params.id === 'job_live'
          ? HttpResponse.json(makeJob({ job_id: 'job_live', status: 'running', progress: 55 }))
          : HttpResponse.json({ error: { code: 'not_found', message: 'gone' } }, { status: 404 }),
      ),
    )
    renderRoute('/jobs')

    const live = await screen.findByRole('progressbar', { name: /Live export/ })
    await waitFor(() => expect(live).toHaveAttribute('value', '55'))
    expect(within(rowFor(/Live export/)).getByText('In progress')).toBeInTheDocument()
    expect(await screen.findByText(/lost track of this job/i)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows an empty state that links to the catalog', async () => {
    server.use(http.get('/api/jobs', () => HttpResponse.json({ items: [] })))
    renderRoute('/jobs')

    expect(await screen.findByRole('link', { name: 'Browse the catalog' })).toHaveAttribute('href', '/')
  })

  it('shows the number of active jobs in the navigation', async () => {
    server.use(
      http.get('/api/jobs', () => HttpResponse.json({ items: [makeJob({ status: 'running', progress: 5 })] })),
      http.get('/api/assets', () => HttpResponse.json({ items: [], next_cursor: null, total: 0 })),
    )
    renderRoute('/')

    const nav = screen.getByRole('navigation', { name: 'Main' })
    const jobsLink = within(nav).getByRole('link', { name: /Jobs/ })
    await waitFor(() => expect(jobsLink).toHaveTextContent(/Jobs\s*1\s*active/))
  })
})
