import { chunkIntoRows, computeGridLayout, CARD_INFO_HEIGHT } from './gridLayout'

describe('computeGridLayout', () => {
  it('shows at least 10 products across two rows on a 1280px desktop container', () => {
    const layout = computeGridLayout(1280)
    expect(layout.columns).toBeGreaterThanOrEqual(5)
    expect(layout.gap).toBe(20)
  })

  it('uses two columns with a compact gap on a phone', () => {
    const layout = computeGridLayout(343)
    expect(layout).toMatchObject({ columns: 2, gap: 12 })
  })

  it('never drops below two columns on very narrow screens', () => {
    expect(computeGridLayout(200).columns).toBe(2)
  })

  it('derives the row height from the square image, the info block and the gap', () => {
    const layout = computeGridLayout(1000)
    expect(layout.rowHeight).toBe(Math.round(layout.cardWidth + CARD_INFO_HEIGHT + layout.gap))
  })
})

describe('chunkIntoRows', () => {
  it('splits items into rows and keeps the remainder in the last row', () => {
    expect(chunkIntoRows([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })

  it('returns no rows for no items', () => {
    expect(chunkIntoRows([], 3)).toEqual([])
  })
})
