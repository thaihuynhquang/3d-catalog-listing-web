import { queryOptions } from '@tanstack/react-query'
import { apiRequest } from '../../lib/api'
import type { Job } from '../../lib/types'
import { markMissingAsExpired, recordJobs } from './jobArchive'

export const MAX_LABEL_LENGTH = 100

export function createJob(label: string): Promise<{ job_id: string }> {
  return apiRequest<{ job_id: string }>('/api/jobs', {
    method: 'POST',
    body: { label: label.slice(0, MAX_LABEL_LENGTH) },
  })
}

export function cancelJob(jobId: string): Promise<Job> {
  return apiRequest<Job>(`/api/jobs/${encodeURIComponent(jobId)}/cancel`, { method: 'POST' })
}

export const jobsQueryKey = ['jobs'] as const

async function fetchAndArchiveJobs(signal: AbortSignal): Promise<Job[]> {
  const { items } = await apiRequest<{ items: Job[] }>('/api/jobs', { signal })
  recordJobs(items.map((job) => ({ ...job, expired: false })))
  markMissingAsExpired(new Set(items.map((job) => job.job_id)))
  return items
}

export function jobsQueryOptions() {
  return queryOptions({
    queryKey: jobsQueryKey,
    queryFn: ({ signal }) => fetchAndArchiveJobs(signal),
    staleTime: 0,
  })
}

