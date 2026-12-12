import { useEffect, useState } from 'react'
import { resolveUrl } from '../../lib/api'
import type { Frame } from '../../lib/types'
import { progressiveLoadOrder } from './frameMath'

const CONCURRENCY = 4

export type FrameBitmaps = {
  bitmaps: readonly (ImageBitmap | undefined)[]
  loadedCount: number
  failed: boolean
}

async function loadBitmap(frame: Frame, size: number, signal: AbortSignal, highPriority: boolean): Promise<ImageBitmap> {
  const response = await fetch(resolveUrl(frame.url), { signal, priority: highPriority ? 'high' : 'auto' } as RequestInit)
  if (!response.ok) throw new Error(`Frame ${frame.index} failed with ${response.status}`)
  const blob = await response.blob()
  return createImageBitmap(blob, { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' })
}

const EMPTY: FrameBitmaps = { bitmaps: [], loadedCount: 0, failed: false }

type LoadState = FrameBitmaps & { source: readonly Frame[] | undefined }

export function useFrameBitmaps(frames: readonly Frame[] | undefined, size: number): FrameBitmaps {
  const [state, setState] = useState<LoadState>({ ...EMPTY, source: undefined })

  useEffect(() => {
    if (!frames?.length || size <= 0) return

    const controller = new AbortController()
    const bitmaps: (ImageBitmap | undefined)[] = new Array(frames.length).fill(undefined)
    const queue = progressiveLoadOrder(frames.length)
    let loadedCount = 0
    let failed = false
    let frameRequest = 0

    const publish = () => {
      if (frameRequest) return
      frameRequest = requestAnimationFrame(() => {
        frameRequest = 0
        if (!controller.signal.aborted) setState({ bitmaps: [...bitmaps], loadedCount, failed, source: frames })
      })
    }

    const worker = async () => {
      for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
        try {
          const bitmap = await loadBitmap(frames[next], size, controller.signal, next === 0)
          if (controller.signal.aborted) {
            bitmap.close()
            return
          }
          bitmaps[next] = bitmap
          loadedCount += 1
        } catch {
          if (controller.signal.aborted) return
          failed = true
        }
        publish()
      }
    }

    for (let i = 0; i < CONCURRENCY; i++) void worker()

    return () => {
      controller.abort()
      cancelAnimationFrame(frameRequest)
      for (const bitmap of bitmaps) bitmap?.close()
    }
  }, [frames, size])

  return state.source === frames ? state : EMPTY
}
