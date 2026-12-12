export type AssetStatus = 'draft' | 'review' | 'approved' | 'archived'

export type Asset = {
  id: string
  name: string
  project: string
  status: AssetStatus
  created_at: string
  width: number
  height: number
  url: string
}

export type AssetPage = {
  items: Asset[]
  next_cursor: string | null
  total: number
}

export type Frame = {
  index: number
  angle: number
  url: string
  width: number
  height: number
}

export type ProductFrames = {
  product_id: string
  frames: Frame[]
}

export type JobStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled'

export type Job = {
  job_id: string
  status: JobStatus
  progress: number
  created_at: string
  error: string | null
  label?: string | null
}
