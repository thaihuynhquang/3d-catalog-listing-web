import { markMissingAsExpired, mergeJob, recordJobs, resetJobArchiveForTests, type ArchivedJob } from './jobArchive'
import { makeJob } from '../../test/fixtures'

const STORAGE_KEY = 'oak-atlas:jobs:v1'

function stored(): Record<string, ArchivedJob> {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
}

describe('mergeJob', () => {
  const base: ArchivedJob = { ...makeJob({ status: 'running', progress: 40, label: 'Export' }), productId: 'ast_1', recordedAt: 1 }

  it('never lowers progress and keeps the label and product of the first record', () => {
    expect(mergeJob(base, { job_id: base.job_id, progress: 30, label: null })).toMatchObject({
      progress: 40,
      label: 'Export',
      productId: 'ast_1',
    })
  })

  it('keeps a finished state when a stale active snapshot arrives', () => {
    const cancelled = { ...base, status: 'cancelled' as const }
    expect(mergeJob(cancelled, { job_id: base.job_id, status: 'running', progress: 45 })).toBe(cancelled)
  })

  it('creates a queued record for a new job', () => {
    expect(mergeJob(undefined, { job_id: 'job_new' }, 1000)).toMatchObject({ status: 'queued', progress: 0, recordedAt: 1000 })
  })
})

describe('job archive storage', () => {
  beforeEach(() => resetJobArchiveForTests())

  it('persists jobs to localStorage', () => {
    recordJobs([makeJob({ job_id: 'job_a', status: 'done', progress: 100 })])
    expect(stored().job_a).toMatchObject({ status: 'done', progress: 100 })
  })

  it('keeps finished jobs that the server purged and marks them expired', () => {
    recordJobs([makeJob({ job_id: 'job_a', status: 'done', progress: 100 })])
    markMissingAsExpired(new Set())
    expect(stored().job_a).toMatchObject({ status: 'done', expired: true })
  })

  it('does not expire a just-created active job that an in-flight list response missed', () => {
    const now = Date.now()
    recordJobs([{ job_id: 'job_new', status: 'queued', progress: 0 }])
    markMissingAsExpired(new Set(), now + 1000)
    expect(stored().job_new.expired).toBeUndefined()
    markMissingAsExpired(new Set(), now + 5 * 60 * 1000)
    expect(stored().job_new.expired).toBe(true)
  })
})
