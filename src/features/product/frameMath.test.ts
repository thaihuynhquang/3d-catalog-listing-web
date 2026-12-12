import { clampPan, clampZoom, indexAfterDrag, nearestLoadedIndex, progressiveLoadOrder, wrapIndex } from './frameMath'

describe('wrapIndex', () => {
  it('wraps negative and overflowing indexes around the circle', () => {
    expect(wrapIndex(-1, 36)).toBe(35)
    expect(wrapIndex(36, 36)).toBe(0)
    expect(wrapIndex(73, 36)).toBe(1)
  })
})

describe('progressiveLoadOrder', () => {
  it('loads opposite and quarter angles first so a coarse rotation works early', () => {
    expect(progressiveLoadOrder(36).slice(0, 4)).toEqual([0, 18, 9, 27])
  })

  it('contains every frame exactly once', () => {
    const order = progressiveLoadOrder(36)
    expect(order).toHaveLength(36)
    expect(new Set(order).size).toBe(36)
  })
})

describe('nearestLoadedIndex', () => {
  it('returns the target when it is loaded', () => {
    expect(nearestLoadedIndex(5, () => true, 36)).toBe(5)
  })

  it('falls back to the closest loaded frame, across the 0°/350° seam', () => {
    const loaded = new Set([0, 18])
    expect(nearestLoadedIndex(34, (i) => loaded.has(i), 36)).toBe(0)
    expect(nearestLoadedIndex(16, (i) => loaded.has(i), 36)).toBe(18)
  })

  it('returns -1 when nothing is loaded', () => {
    expect(nearestLoadedIndex(3, () => false, 36)).toBe(-1)
  })
})

describe('indexAfterDrag', () => {
  it('turns one frame per step of drag distance in both directions', () => {
    expect(indexAfterDrag(0, -30, 10, 36)).toBe(3)
    expect(indexAfterDrag(0, 30, 10, 36)).toBe(33)
    expect(indexAfterDrag(10, 4, 10, 36)).toBe(10)
  })
})

describe('zoom and pan limits', () => {
  it('keeps zoom between 1x and 4x', () => {
    expect(clampZoom(0.5)).toBe(1)
    expect(clampZoom(9)).toBe(4)
  })

  it('keeps the zoomed image covering the stage', () => {
    expect(clampPan({ x: 500, y: -500 }, 2, 400)).toEqual({ x: 200, y: -200 })
    expect(clampPan({ x: 50, y: 50 }, 1, 400)).toEqual({ x: 0, y: 0 })
  })
})
