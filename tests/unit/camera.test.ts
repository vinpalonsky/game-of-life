import { expect, test } from 'vitest'
import { cellAt, fit, keepOnBoard, lineBetween, MAX_SCALE, pan, zoomAt } from '../../src/camera'

const size = { width: 800, height: 600 }
const board = { cols: 512, rows: 320 }

test('the camera position is shown at the center of the view', () => {
  expect(cellAt({ row: 100.5, col: 200.5, scale: 10 }, size, 400, 300)).toEqual([100, 200])
  expect(cellAt({ row: 100.5, col: 200.5, scale: 10 }, size, 410, 290)).toEqual([99, 201])
})

test('zooming keeps the cell under the pointer in place', () => {
  const before = { row: 100, col: 200, scale: 8 }
  const after = zoomAt(before, size, 123, 456, 1.7)
  expect(after.scale).toBeCloseTo(13.6)
  expect(cellAt(after, size, 123, 456)).toEqual(cellAt(before, size, 123, 456))
})

test('zoom has a maximum', () => {
  expect(zoomAt({ row: 1, col: 1, scale: 40 }, size, 0, 0, 100).scale).toBe(MAX_SCALE)
})

test('panning follows the finger', () => {
  expect(pan({ row: 100, col: 200, scale: 10 }, 50, -20)).toEqual({ row: 102, col: 195, scale: 10 })
})

test('fit shows the whole board in wide and narrow views', () => {
  expect(fit(size, board).scale).toBeCloseTo(800 / 512)
  expect(fit({ width: 2000, height: 320 }, board).scale).toBeCloseTo(1)
  expect(fit(size, board)).toMatchObject({ row: 160, col: 256 })
})

test('the board cannot be lost out of view or shrunk below its fit', () => {
  const lost = keepOnBoard({ row: -500, col: 9999, scale: 0.01 }, size, board)
  expect(lost).toEqual({ row: 0, col: 512, scale: fit(size, board).scale })
})

test('lines have no gaps, in any direction', () => {
  expect(lineBetween([5, 5], [5, 5])).toEqual([[5, 5]])
  for (const end of [[0, 40], [40, 3], [-20, -7]] as const) {
    const line = lineBetween([0, 0], end)
    expect(line[0]).toEqual([0, 0])
    expect(line.at(-1)).toEqual(end)
    for (let i = 1; i < line.length; i++) {
      expect(Math.abs(line[i][0] - line[i - 1][0])).toBeLessThanOrEqual(1)
      expect(Math.abs(line[i][1] - line[i - 1][1])).toBeLessThanOrEqual(1)
    }
  }
})
