import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { errorMessage } from '../../lib/api'
import { JobRow } from './JobRow'
import { STATUS_LABELS } from './jobStatus'
import { useJobs } from './useJobs'
import './jobs.css'

const FOREGROUND_POLL_MS = 1500

export function JobsPage() {
  const { jobs, activeCount, query } = useJobs(FOREGROUND_POLL_MS)
  const announcement = useStatusAnnouncements(jobs)

  return (
    <div className="jobs-page">
      <header className="jobs-page__header">
        <div>
          <h1>Jobs</h1>
          <p className="jobs-page__summary">
            {jobs.length === 0
              ? 'No jobs yet.'
              : `${jobs.length} ${jobs.length === 1 ? 'job' : 'jobs'} · ${activeCount} active`}
          </p>
        </div>
        {query.isFetching ? (
          <span className="jobs-page__sync" aria-hidden="true">
            <span className="spinner" /> Updating
          </span>
        ) : null}
      </header>

      <p className="visually-hidden" role="status">
        {announcement}
      </p>

      {query.isError ? (
        <p className="notice notice--error" role="alert">
          Couldn’t refresh job statuses. {errorMessage(query.error)} Showing the last known state.
        </p>
      ) : null}

      {jobs.length === 0 ? (
        query.isPending ? (
          <p className="jobs-page__empty">Loading jobs…</p>
        ) : (
          <div className="jobs-page__empty">
            <p>Start an export job from any product page to see it here.</p>
            <Link to="/" className="button">
              Browse the catalog
            </Link>
          </div>
        )
      ) : (
        <ul className="job-list" aria-label="Jobs">
          {jobs.map((job) => (
            <JobRow key={job.job_id} job={job} />
          ))}
        </ul>
      )}
    </div>
  )
}

function useStatusAnnouncements(jobs: { job_id: string; status: keyof typeof STATUS_LABELS; label?: string | null }[]) {
  const previous = useRef<Map<string, string> | null>(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    const current = new Map(jobs.map((job) => [job.job_id, job.status]))
    const before = previous.current
    previous.current = current
    if (!before) return
    const changed = jobs.find((job) => before.has(job.job_id) && before.get(job.job_id) !== job.status)
    if (changed) setAnnouncement(`${changed.label || changed.job_id}: ${STATUS_LABELS[changed.status]}`)
  }, [jobs])

  return announcement
}
