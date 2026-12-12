import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router'

const offsetsByHistoryEntry = new Map<string, number>()

export function useHistoryScrollOffset(): number {
  const { key } = useLocation()

  useLayoutEffect(() => {
    return () => {
      offsetsByHistoryEntry.set(key, window.scrollY)
    }
  }, [key])

  return offsetsByHistoryEntry.get(key) ?? 0
}
