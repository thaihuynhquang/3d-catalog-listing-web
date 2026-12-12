import type { Asset, AssetPage, Frame, Job } from '../lib/types'

export function makeAsset(index: number, overrides: Partial<Asset> = {}): Asset {
  const id = `ast_${String(index).padStart(5, '0')}`
  return {
    id,
    name: `Stella poster ${String(index).padStart(4, '0')}`,
    project: 'Nordic Loft',
    status: 'approved',
    created_at: '2026-03-14T08:21:00Z',
    width: 500,
    height: 500,
    url: `/img/assets/${id}.png`,
    ...overrides,
  }
}

export function makePage(start: number, count: number, total: number, nextCursor: string | null): AssetPage {
  return {
    items: Array.from({ length: count }, (_, offset) => makeAsset(start + offset)),
    next_cursor: nextCursor,
    total,
  }
}

export function makeFrames(productId: string, count = 36): Frame[] {
  return Array.from({ length: count }, (_, index) => ({
    index,
    angle: index * 10,
    url: `/img/frames/${productId}/${index}.png`,
    width: 1920,
    height: 1920,
  }))
}

export function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    job_id: 'job_000000000001',
    status: 'queued',
    progress: 0,
    created_at: '2026-03-14T08:21:00Z',
    error: null,
    label: null,
    ...overrides,
  }
}
