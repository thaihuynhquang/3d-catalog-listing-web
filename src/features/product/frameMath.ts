export function wrapIndex(index: number, count: number): number {
  return ((index % count) + count) % count
}

export function progressiveLoadOrder(count: number): number[] {
  const order: number[] = []
  const seen = new Set<number>()
  for (let step = count; step >= 1; step = Math.floor(step / 2)) {
    for (let index = 0; index < count; index += step) {
      if (!seen.has(index)) {
        seen.add(index)
        order.push(index)
      }
    }
    if (step === 1) break
  }
  return order
}

export function nearestLoadedIndex(target: number, isLoaded: (index: number) => boolean, count: number): number {
  for (let distance = 0; distance <= Math.floor(count / 2); distance++) {
    const after = wrapIndex(target + distance, count)
    if (isLoaded(after)) return after
    const before = wrapIndex(target - distance, count)
    if (isLoaded(before)) return before
  }
  return -1
}

export function indexAfterDrag(startIndex: number, deltaX: number, pixelsPerFrame: number, count: number): number {
  return wrapIndex(startIndex - Math.round(deltaX / pixelsPerFrame), count)
}

export const MIN_ZOOM = 1
export const MAX_ZOOM = 4

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

export function clampPan(pan: { x: number; y: number }, zoom: number, size: number): { x: number; y: number } {
  const limit = ((zoom - 1) * size) / 2
  const clamp = (value: number) => Math.min(limit, Math.max(-limit, value))
  return { x: clamp(pan.x), y: clamp(pan.y) }
}
