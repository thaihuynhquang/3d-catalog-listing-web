import { useLayoutEffect, useState, type RefObject } from 'react'
import { computeGridLayout, type GridLayout } from './gridLayout'

const FALLBACK_WIDTH = 1200

type MeasuredLayout = GridLayout & { offsetTop: number }

let lastMeasuredLayout: MeasuredLayout | null = null

export function useGridLayout(ref: RefObject<HTMLElement | null>): MeasuredLayout {
  const [state, setState] = useState(
    () => lastMeasuredLayout ?? { ...computeGridLayout(FALLBACK_WIDTH), offsetTop: 0 },
  )

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    const update = () => {
      const width = element.clientWidth || FALLBACK_WIDTH
      const offsetTop = element.getBoundingClientRect().top + window.scrollY
      const next = { ...computeGridLayout(width), offsetTop }
      lastMeasuredLayout = next
      setState((previous) => {
        const unchanged =
          previous.columns === next.columns && previous.rowHeight === next.rowHeight && previous.offsetTop === next.offsetTop
        return unchanged ? previous : next
      })
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return state
}
