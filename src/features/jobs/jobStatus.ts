import type { Job, JobStatus } from '../../lib/types'

const ACTIVE_STATUSES: ReadonlySet<JobStatus> = new Set(['queued', 'running'])

export function isActive(job: Pick<Job, 'status'>): boolean {
  return ACTIVE_STATUSES.has(job.status)
}

export const STATUS_LABELS: Record<JobStatus, string> = {
  queued: 'Queued',
  running: 'In progress',
  done: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
}
