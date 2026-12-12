import { useRef } from 'react'
import { render } from '@testing-library/react'
import { computeGridLayout } from './gridLayout'
import { useGridLayout } from './useGridLayout'

const PHONE_CONTAINER_WIDTH = 358

function Probe({ onRender }: { onRender: (columns: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const { columns } = useGridLayout(ref)
  onRender(columns)
  return <div ref={ref} />
}

describe('useGridLayout', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(PHONE_CONTAINER_WIDTH)
  })

  it('starts from the last measured layout when the grid mounts again, so a restored scroll offset is not clamped', () => {
    const phoneColumns = computeGridLayout(PHONE_CONTAINER_WIDTH).columns

    const firstMount: number[] = []
    const { unmount } = render(<Probe onRender={(columns) => firstMount.push(columns)} />)
    expect(firstMount.at(-1)).toBe(phoneColumns)
    unmount()

    const secondMount: number[] = []
    render(<Probe onRender={(columns) => secondMount.push(columns)} />)
    expect(secondMount[0]).toBe(phoneColumns)
  })
})
