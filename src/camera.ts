import type { Cell } from './life'

/** The board position at the center of the view, and the size of a cell in pixels. */
export interface Camera { row: number; col: number; scale: number }
export interface Size { width: number; height: number }
export interface Grid { cols: number; rows: number }

export const MAX_SCALE = 48

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function cellAt(camera: Camera, size: Size, x: number, y: number): Cell {
  return [
    Math.floor(camera.row + (y - size.height / 2) / camera.scale),
    Math.floor(camera.col + (x - size.width / 2) / camera.scale),
  ]
}

export function zoomAt(camera: Camera, size: Size, x: number, y: number, factor: number): Camera {
  const scale = Math.min(MAX_SCALE, camera.scale * factor)
  const dx = x - size.width / 2
  const dy = y - size.height / 2
  return {
    row: camera.row + dy / camera.scale - dy / scale,
    col: camera.col + dx / camera.scale - dx / scale,
    scale,
  }
}

export function pan(camera: Camera, dx: number, dy: number): Camera {
  return { row: camera.row - dy / camera.scale, col: camera.col - dx / camera.scale, scale: camera.scale }
}

export function fit(size: Size, grid: Grid): Camera {
  return { row: grid.rows / 2, col: grid.cols / 2, scale: Math.min(size.width / grid.cols, size.height / grid.rows) }
}

export function keepOnBoard(camera: Camera, size: Size, grid: Grid): Camera {
  return {
    row: clamp(camera.row, 0, grid.rows),
    col: clamp(camera.col, 0, grid.cols),
    scale: clamp(camera.scale, fit(size, grid).scale, MAX_SCALE),
  }
}

/** Every cell on a straight line, so fast strokes leave no gaps. */
export function lineBetween(from: Cell, to: Cell): Cell[] {
  const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]))
  const cells: Cell[] = []
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0
    // "+ 0" turns -0 into 0
    cells.push([Math.round(from[0] + (to[0] - from[0]) * t) + 0, Math.round(from[1] + (to[1] - from[1]) * t) + 0])
  }
  return cells
}
