import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { jobsQueryOptions } from './api'
import { useJobArchive, type ArchivedJob } from './jobArchive'
import { isActive } from './jobStatus'

export function useJobs(pollIntervalMs: number) {
  const archive = useJobArchive()
  const jobs = useMemo(() => Object.values(archive).sort((a, b) => b.created_at.localeCompare(a.created_at)), [archive])
  const activeCount = jobs.filter((job) => isTracked(job)).length

  const query = useQuery({
    ...jobsQueryOptions(),
    refetchInterval: activeCount > 0 ? pollIntervalMs : false,
    refetchIntervalInBackground: false,
  })

  return { jobs, activeCount, query }
}

export function isTracked(job: ArchivedJob): boolean {
  return isActive(job) && !job.expired
}
