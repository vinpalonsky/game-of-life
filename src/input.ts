/** What the board does with a mouse, pen or touch. Positions are in pixels inside the board. */
export interface PointerActions {
  /** Whether this press moves the view, places a pattern or paints. */
  start(x: number, y: number, erase: boolean): 'pan' | 'place' | 'paint'
  paint(fromX: number, fromY: number, x: number, y: number): void
  /** A second finger arrived, so the stroke was meant as a zoom. */
  undoStroke(): void
  place(x: number, y: number): void
  hover(x: number, y: number): void
  leave(): void
  pan(dx: number, dy: number): void
  zoom(x: number, y: number, factor: number): void
}

const MIDDLE = 1
const RIGHT = 2

export function listenToPointers(board: HTMLElement, actions: PointerActions): void {
  const touches = new Map<number, { x: number; y: number }>()
  let mode: 'pan' | 'place' | 'paint' | 'pinch' | null = null

  const at = (event: MouseEvent) => {
    const box = board.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }
  const middle = () => {
    const [a, b] = [...touches.values()]
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
  }

  board.addEventListener('pointerdown', (event) => {
    if (event.button > RIGHT || touches.size === 2) return
    board.setPointerCapture(event.pointerId)
    const point = at(event)
    touches.set(event.pointerId, point)
    if (touches.size === 2) {
      if (mode === 'paint') actions.undoStroke()
      actions.leave()
      mode = 'pinch'
    } else if (event.button === MIDDLE) {
      event.preventDefault()
      mode = 'pan'
    } else {
      mode = actions.start(point.x, point.y, event.button === RIGHT)
      if (mode === 'paint') actions.paint(point.x, point.y, point.x, point.y)
      if (mode === 'place') actions.hover(point.x, point.y)
    }
    board.classList.toggle('dragging', mode === 'pan')
  })

  board.addEventListener('pointermove', (event) => {
    const point = at(event)
    const last = touches.get(event.pointerId)
    if (!last) {
      if (!touches.size) actions.hover(point.x, point.y)
      return
    }
    const before = touches.size === 2 ? middle() : null
    touches.set(event.pointerId, point)
    if (mode === 'pinch' && before) {
      const after = middle()
      actions.pan(after.x - before.x, after.y - before.y)
      actions.zoom(after.x, after.y, after.apart / before.apart)
    }
    if (mode === 'pan') actions.pan(point.x - last.x, point.y - last.y)
    if (mode === 'paint') actions.paint(last.x, last.y, point.x, point.y)
    if (mode === 'place') actions.hover(point.x, point.y)
  })

  const end = (event: PointerEvent) => {
    if (!touches.delete(event.pointerId)) return
    if (mode === 'place' && event.type === 'pointerup') {
      const { x, y } = at(event)
      actions.place(x, y)
    }
    // After a pinch, the finger that stays must not start drawing
    if (mode !== 'pinch' || !touches.size) mode = null
    board.classList.remove('dragging')
    if (event.pointerType !== 'mouse') actions.leave()
  }
  board.addEventListener('pointerup', end)
  board.addEventListener('pointercancel', end)
  board.addEventListener('pointerleave', () => {
    if (!touches.size) actions.leave()
  })
  board.addEventListener('contextmenu', (event) => event.preventDefault())
  board.addEventListener('wheel', (event) => {
    event.preventDefault()
    const { x, y } = at(event)
    // Some mice report lines instead of pixels
    const pixels = event.deltaMode ? event.deltaY * 30 : event.deltaY
    actions.zoom(x, y, Math.exp(-Math.max(-150, Math.min(150, pixels)) * (event.ctrlKey ? 0.01 : 0.002)))
  }, { passive: false })
}
