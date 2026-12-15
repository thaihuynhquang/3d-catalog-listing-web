import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { errorMessage } from '../../lib/api'
import { createJob, jobsQueryKey } from '../jobs/api'
import { recordJobs } from '../jobs/jobArchive'

type StartJobButtonProps = {
  productId: string
  productName: string
}

export function StartJobButton({ productId, productName }: StartJobButtonProps) {
  const queryClient = useQueryClient()
  const label = `360° render export · ${productName}`
  const mutation = useMutation({
    mutationFn: () => createJob(label),
    onSuccess: ({ job_id }) => {
      recordJobs([{ job_id, label, productId, status: 'queued', progress: 0, created_at: new Date().toISOString() }])
      void queryClient.invalidateQueries({ queryKey: jobsQueryKey })
    },
  })

  return (
    <section className="job-trigger" aria-labelledby="job-trigger-title">
      <h2 id="job-trigger-title">Export 360° render</h2>
      <p>Generate a high-resolution render package for this product. It runs in the background and takes about a minute.</p>
      <button type="button" className="button" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
        {mutation.isPending ? (
          <>
            <span className="spinner" aria-hidden="true" /> Sending request…
          </>
        ) : (
          'Start export job'
        )}
      </button>
      <div role="status" className="job-trigger__status">
        {mutation.isSuccess ? (
          <p className="notice notice--success">
            <strong>Request accepted.</strong> Job <code>{mutation.data.job_id}</code> is queued.{' '}
            <Link to="/jobs">View job status</Link>
          </p>
        ) : null}
      </div>
      {mutation.isError ? (
        <p className="notice notice--error" role="alert">
          The job could not be started. {errorMessage(mutation.error)}
        </p>
      ) : null}
    </section>
  )
}
