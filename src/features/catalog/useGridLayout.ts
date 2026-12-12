import { useLayoutEffect, useState, type RefObject } from 'react'
import { computeGridLayout, type GridLayout } from './gridLayout'

const FALLBACK_WIDTH = 1200

export function useGridLayout(ref: RefObject<HTMLElement | null>): GridLayout & { offsetTop: number } {
  const [state, setState] = useState(() => ({ ...computeGridLayout(FALLBACK_WIDTH), offsetTop: 0 }))

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    const update = () => {
      const width = element.clientWidth || FALLBACK_WIDTH
      const offsetTop = element.getBoundingClientRect().top + window.scrollY
      setState((previous) => {
        const next = computeGridLayout(width)
        const unchanged =
          previous.columns === next.columns && previous.rowHeight === next.rowHeight && previous.offsetTop === offsetTop
        return unchanged ? previous : { ...next, offsetTop }
      })
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return state
}
