import { queryOptions } from '@tanstack/react-query'
import { ApiError, apiRequest } from '../../lib/api'
import type { Job } from '../../lib/types'
import { getArchivedJobs, markMissingAsExpired, recordJobs } from './jobArchive'
import { isActive } from './jobStatus'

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

function isMissingEndpoint(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 405)
}

async function fetchTrackedJobsOneByOne(signal: AbortSignal): Promise<Job[]> {
  const tracked = getArchivedJobs().filter((job) => isActive(job) && !job.expired)
  const results = await Promise.all(
    tracked.map((job) =>
      apiRequest<Job>(`/api/jobs/${encodeURIComponent(job.job_id)}`, { signal }).catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 404) return null
        throw error
      }),
    ),
  )
  const found = results.filter((job): job is Job => job !== null)
  const foundIds = new Set(found.map((job) => job.job_id))
  recordJobs([
    ...found,
    ...tracked.filter((job) => !foundIds.has(job.job_id)).map((job) => ({ job_id: job.job_id, expired: true })),
  ])
  return found
}

let listEndpointMissing = false

async function fetchAndArchiveJobs(signal: AbortSignal): Promise<Job[]> {
  if (listEndpointMissing) return fetchTrackedJobsOneByOne(signal)
  let items: Job[]
  try {
    items = (await apiRequest<{ items: Job[] }>('/api/jobs', { signal })).items
  } catch (error) {
    if (!isMissingEndpoint(error)) throw error
    listEndpointMissing = true
    return fetchTrackedJobsOneByOne(signal)
  }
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

export function resetJobsApiForTests() {
  listEndpointMissing = false
}
