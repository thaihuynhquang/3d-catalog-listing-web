import { useJobs } from './useJobs'

const BACKGROUND_POLL_MS = 5000

export function JobsNavBadge() {
  const { activeCount } = useJobs(BACKGROUND_POLL_MS)
  if (activeCount === 0) return null
  return (
    <span className="nav-badge">
      {activeCount}
      <span className="visually-hidden"> active</span>
    </span>
  )
}
