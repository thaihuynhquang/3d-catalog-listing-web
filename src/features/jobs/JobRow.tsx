import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ApiError, errorMessage } from '../../lib/api'
import { cancelJob, jobsQueryKey } from './api'
import { recordJobs, type ArchivedJob } from './jobArchive'
import { STATUS_LABELS } from './jobStatus'
import { isTracked } from './useJobs'

const timeFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'medium' })

function cancelErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 409) return 'The job had already finished, so it was not cancelled.'
  if (error instanceof ApiError && error.status === 404) return 'The server no longer knows this job.'
  return `Cancellation failed. ${errorMessage(error)}`
}

export function JobRow({ job }: { job: ArchivedJob }) {
  const queryClient = useQueryClient()
  const cancel = useMutation({
    mutationFn: () => cancelJob(job.job_id),
    onSuccess: (snapshot) => recordJobs([snapshot]),
    onSettled: () => queryClient.invalidateQueries({ queryKey: jobsQueryKey }),
  })

  const tracked = isTracked(job)
  const progressId = `${job.job_id}-progress`
  const title = job.label || 'Untitled job'

  return (
    <li className={`job-row job-row--${job.status}`}>
      <div className="job-row__main">
        <h2 className="job-row__title">
          {job.productId ? <Link to="/products/$productId" params={{ productId: job.productId }}>{title}</Link> : title}
        </h2>
        <p className="job-row__meta">
          <code>{job.job_id}</code> · Started <time dateTime={job.created_at}>{timeFormat.format(new Date(job.created_at))}</time>
        </p>
      </div>

      <span className={`badge badge--${job.status}`}>{STATUS_LABELS[job.status]}</span>

      <div className="job-row__progress">
        <label htmlFor={progressId} className="visually-hidden">
          Progress of {title}
        </label>
        <progress id={progressId} max={100} value={job.progress} />
        <span className="job-row__percent" aria-hidden="true">
          {job.progress}%
        </span>
      </div>

      <div className="job-row__actions">
        {tracked ? (
          <button
            type="button"
            className="button button--danger button--small"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate()}
          >
            {cancel.isPending ? 'Cancelling…' : 'Cancel'}
          </button>
        ) : null}
      </div>

      <div className="job-row__notes" role="status">
        {cancel.isPending ? <p className="job-row__note">Sending cancellation request…</p> : null}
        {cancel.isSuccess ? (
          <p className="job-row__note job-row__note--success">
            Cancellation received. The job stopped at {cancel.data.progress}%.
          </p>
        ) : null}
        {cancel.isError ? <p className="job-row__note job-row__note--error">{cancelErrorMessage(cancel.error)}</p> : null}
        {job.expired ? (
          <p className="job-row__note">
            {isTracked({ ...job, expired: false })
              ? 'The server lost track of this job (it may have restarted). Showing the last known state.'
              : 'Removed from the server after completion. Showing the last known state.'}
          </p>
        ) : null}
        {job.error ? <p className="job-row__note job-row__note--error">{job.error}</p> : null}
      </div>
    </li>
  )
}
