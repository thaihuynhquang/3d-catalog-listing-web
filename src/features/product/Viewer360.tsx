import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { resolveUrl } from '../../lib/api'
import type { Frame } from '../../lib/types'
import { clampPan, clampZoom, indexAfterDrag, MAX_ZOOM, MIN_ZOOM, nearestLoadedIndex, wrapIndex } from './frameMath'
import { useFrameBitmaps } from './useFrameBitmaps'

const MAX_BITMAP_SIZE = 1280
const DRAG_TURNS_PER_WIDTH = 0.8
const SPIN_FRAME_MS = 70
const ZOOM_STEP = 0.5

type Point = { x: number; y: number }
type View = { zoom: number; pan: Point }

const INITIAL_VIEW: View = { zoom: MIN_ZOOM, pan: { x: 0, y: 0 } }

function zoomView(view: View, nextZoom: number, size: number): View {
  const zoom = clampZoom(nextZoom)
  return { zoom, pan: clampPan(view.pan, zoom, size) }
}

function initialBitmapSize(): number {
  const cssSize = Math.min(window.innerWidth, 760)
  return Math.min(MAX_BITMAP_SIZE, Math.ceil(cssSize * (window.devicePixelRatio || 1)))
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

type Viewer360Props = {
  frames: readonly Frame[]
  productName: string
}

export function Viewer360({ frames, productName }: Viewer360Props) {
  const count = frames.length
  const [bitmapSize] = useState(initialBitmapSize)
  const { bitmaps, loadedCount, failed } = useFrameBitmaps(frames, bitmapSize)
  const [index, setIndex] = useState(0)
  const [view, setView] = useState<View>(INITIAL_VIEW)
  const { zoom, pan } = view
  const [spinning, setSpinning] = useState(false)
  const [dragging, setDragging] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef<{ startIndex: number; startX: number; startPan: Point; startPoint: Point; pinchDistance: number; startZoom: number } | null>(null)
  const instructionsId = useId()

  const displayIndex = nearestLoadedIndex(index, (i) => bitmaps[i] !== undefined, count)
  const isReady = displayIndex !== -1
  const angle = frames[index]?.angle ?? 0
  const zoomed = zoom > MIN_ZOOM

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const bitmap = displayIndex === -1 ? undefined : bitmaps[displayIndex]
    const context = canvas?.getContext('2d')
    if (!canvas || !bitmap || !context) return
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  }, [bitmaps, displayIndex])

  useEffect(() => {
    if (!spinning) return
    let last = performance.now()
    let handle = requestAnimationFrame(function step(now) {
      if (now - last >= SPIN_FRAME_MS) {
        last = now
        setIndex((current) => wrapIndex(current + 1, count))
      }
      handle = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(handle)
  }, [spinning, count])

  const stageSize = () => stageRef.current?.clientWidth ?? 1

  const applyZoom = (nextZoom: number) => {
    const size = stageSize()
    setView((current) => zoomView(current, nextZoom, size))
  }

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const size = stage.clientWidth
      setView((current) => zoomView(current, current.zoom * Math.exp(-event.deltaY / 200), size))
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [])

  const startGesture = () => {
    const points = [...pointers.current.values()]
    const [first, second] = points
    gesture.current = {
      startIndex: index,
      startX: first.x,
      startPan: pan,
      startPoint: first,
      pinchDistance: second ? distance(first, second) : 0,
      startZoom: zoom,
    }
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !isReady) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    setSpinning(false)
    setDragging(true)
    startGesture()
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const points = [...pointers.current.values()]
    const start = gesture.current
    const size = stageSize()

    if (points.length >= 2 && start.pinchDistance > 0) {
      applyZoom(start.startZoom * (distance(points[0], points[1]) / start.pinchDistance))
      return
    }
    const point = points[0]
    if (zoomed) {
      const nextPan = { x: start.startPan.x + point.x - start.startPoint.x, y: start.startPan.y + point.y - start.startPoint.y }
      setView({ zoom, pan: clampPan(nextPan, zoom, size) })
      return
    }
    const pixelsPerFrame = size / DRAG_TURNS_PER_WIDTH / count
    setIndex(indexAfterDrag(start.startIndex, point.x - start.startX, pixelsPerFrame, count))
  }

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return
    if (pointers.current.size > 0) {
      startGesture()
      return
    }
    gesture.current = null
    setDragging(false)
  }

  const resetZoom = () => setView(INITIAL_VIEW)

  const transform = `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
  const progressPercent = Math.round((loadedCount / count) * 100)

  return (
    <figure className="viewer">
      <div
        ref={stageRef}
        className={`viewer__stage${dragging ? ' is-dragging' : ''}${zoomed ? ' is-zoomed' : ''}`}
        aria-describedby={instructionsId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onDoubleClick={() => (zoomed ? resetZoom() : applyZoom(2))}
      >
        <canvas
          ref={canvasRef}
          width={bitmapSize}
          height={bitmapSize}
          className="viewer__canvas"
          style={{ transform }}
          role="img"
          aria-label={`${productName}, rotated ${angle}°`}
        />
        {zoomed && displayIndex !== -1 ? (
          <img
            src={resolveUrl(frames[displayIndex].url)}
            alt=""
            className="viewer__hires"
            style={{ transform }}
            width={frames[displayIndex].width}
            height={frames[displayIndex].height}
            draggable={false}
            decoding="async"
          />
        ) : null}
        {!isReady ? (
          <div className="viewer__loading">
            {failed ? <p role="alert">The 360° images could not be loaded.</p> : <span className="spinner" aria-hidden="true" />}
          </div>
        ) : null}
        <span className="viewer__angle" aria-hidden="true">
          {angle}°
        </span>
      </div>

      {loadedCount < count ? (
        <div className="viewer__progress">
          <label htmlFor={`${instructionsId}-progress`}>Loading 360° view</label>
          <progress id={`${instructionsId}-progress`} max={100} value={progressPercent} />
          <span aria-hidden="true">{progressPercent}%</span>
        </div>
      ) : null}
      {failed && isReady ? <p className="viewer__warning">Some angles could not be loaded; the nearest angle is shown.</p> : null}

      <div className="viewer__controls">
        <label className="viewer__slider">
          <span className="visually-hidden">Rotation angle</span>
          <input
            type="range"
            min={0}
            max={count - 1}
            step={1}
            value={index}
            aria-valuetext={`${angle}°`}
            disabled={!isReady}
            onChange={(event) => {
              setSpinning(false)
              setIndex(Number(event.target.value))
            }}
          />
        </label>
        <div className="viewer__buttons">
          <button
            type="button"
            className="button button--secondary button--small"
            aria-pressed={spinning}
            disabled={!isReady}
            onClick={() => setSpinning((value) => !value)}
          >
            {spinning ? 'Pause' : 'Auto-rotate'}
          </button>
          <button type="button" className="button button--secondary button--small" aria-label="Zoom out" disabled={!zoomed} onClick={() => applyZoom(zoom - ZOOM_STEP)}>
            −
          </button>
          <output className="viewer__zoom" aria-live="polite">
            {Math.round(zoom * 100)}%
          </output>
          <button type="button" className="button button--secondary button--small" aria-label="Zoom in" disabled={!isReady || zoom >= MAX_ZOOM} onClick={() => applyZoom(zoom + ZOOM_STEP)}>
            +
          </button>
          <button type="button" className="button button--secondary button--small" disabled={!zoomed} onClick={resetZoom}>
            Reset
          </button>
        </div>
      </div>
      <figcaption id={instructionsId} className="viewer__hint">
        Drag to rotate · pinch, Ctrl + scroll or double-click to zoom · use the slider or arrow keys for every angle
      </figcaption>
    </figure>
  )
}
