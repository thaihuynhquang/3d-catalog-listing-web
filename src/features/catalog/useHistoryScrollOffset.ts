import { useLayoutEffect } from 'react'
import { useLocation } from '@tanstack/react-router'

const offsetsByHistoryEntry = new Map<string, number>()

export function useHistoryScrollOffset(): number {
  const key = useLocation({ select: (location) => location.state.__TSR_key ?? location.href })

  useLayoutEffect(() => {
    return () => {
      offsetsByHistoryEntry.set(key, window.scrollY)
    }
  }, [key])

  return offsetsByHistoryEntry.get(key) ?? 0
}
