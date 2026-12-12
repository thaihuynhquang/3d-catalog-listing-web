import { useSyncExternalStore } from 'react'
import type { Job } from '../../lib/types'
import { isActive } from './jobStatus'

const STORAGE_KEY = 'oak-atlas:jobs:v1'
const MAX_JOBS = 200
const ACTIVE_JOB_GRACE_MS = 2 * 60 * 1000

export type ArchivedJob = Job & { productId?: string; expired?: boolean; recordedAt: number }

type JobUpdate = Partial<ArchivedJob> & Pick<Job, 'job_id'>

type Archive = Record<string, ArchivedJob>

const listeners = new Set<() => void>()
let cache: Archive | null = null

function read(): Archive {
  if (cache) return cache
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    cache = parsed && typeof parsed === 'object' ? (parsed as Archive) : {}
  } catch {
    cache = {}
  }
  return cache
}

function write(next: Archive) {
  const trimmed = Object.values(next)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, MAX_JOBS)
  cache = Object.fromEntries(trimmed.map((job) => [job.job_id, job]))
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
  } catch {
    // Storage full or blocked: keep the in-memory copy for this session.
  }
  for (const listener of listeners) listener()
}

export function mergeJob(previous: ArchivedJob | undefined, incoming: JobUpdate, now = Date.now()): ArchivedJob {
  if (!previous) {
    return { status: 'queued', progress: 0, created_at: new Date(now).toISOString(), error: null, recordedAt: now, ...incoming }
  }
  if (!isActive(previous) && incoming.status && isActive({ status: incoming.status })) return previous
  return {
    ...previous,
    ...incoming,
    label: incoming.label ?? previous.label,
    productId: incoming.productId ?? previous.productId,
    recordedAt: previous.recordedAt,
    progress: Math.max(previous.progress, incoming.progress ?? 0),
  }
}

export function recordJobs(updates: JobUpdate[]) {
  if (updates.length === 0) return
  const current = read()
  const next = { ...current }
  let changed = false
  for (const update of updates) {
    const merged = mergeJob(current[update.job_id], update)
    if (JSON.stringify(merged) !== JSON.stringify(current[update.job_id])) {
      next[update.job_id] = merged
      changed = true
    }
  }
  if (changed) write(next)
}

export function getArchivedJobs(): ArchivedJob[] {
  return Object.values(read())
}

export function markMissingAsExpired(serverJobIds: ReadonlySet<string>, now = Date.now()) {
  const missing = Object.values(read()).filter(
    (job) =>
      !job.expired &&
      !serverJobIds.has(job.job_id) &&
      (!isActive(job) || now - job.recordedAt > ACTIVE_JOB_GRACE_MS),
  )
  recordJobs(missing.map((job) => ({ job_id: job.job_id, expired: true })))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    cache = null
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function useJobArchive(): Archive {
  return useSyncExternalStore(subscribe, read, read)
}

export function resetJobArchiveForTests() {
  cache = null
}
