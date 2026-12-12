export const CARD_INFO_HEIGHT = 68

export type GridLayout = {
  columns: number
  gap: number
  cardWidth: number
  rowHeight: number
}

export function computeGridLayout(containerWidth: number): GridLayout {
  const compact = containerWidth < 640
  const gap = compact ? 12 : 20
  const minCardWidth = compact ? 150 : 210
  const columns = Math.max(2, Math.floor((containerWidth + gap) / (minCardWidth + gap)))
  const cardWidth = Math.max(0, (containerWidth - gap * (columns - 1)) / columns)
  return { columns, gap, cardWidth, rowHeight: Math.round(cardWidth + CARD_INFO_HEIGHT + gap) }
}

export function chunkIntoRows<T>(items: readonly T[], columns: number): T[][] {
  const rows: T[][] = []
  for (let start = 0; start < items.length; start += columns) {
    rows.push(items.slice(start, start + columns))
  }
  return rows
}
