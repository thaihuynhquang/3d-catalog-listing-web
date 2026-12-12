import type { AssetStatus } from '../lib/types'

const LABELS: Record<AssetStatus, string> = {
  draft: 'Draft',
  review: 'In review',
  approved: 'Approved',
  archived: 'Archived',
}

export function StatusBadge({ status }: { status: AssetStatus }) {
  return <span className={`badge badge--${status}`}>{LABELS[status]}</span>
}
