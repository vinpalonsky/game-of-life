import { describe, expect, test } from 'vitest'
import known from '../known-results.json'
import { Life, TRAIL, type Cell } from '../../src/life'

const sorted = (cells: Iterable<Cell>) => [...cells].map(([r, c]) => [r, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1])
const evolve = (life: Life, generations: number) => {
  for (let i = 0; i < generations; i++) life.step()
}
const board = (cells: Iterable<Cell>, { rows = 75, cols = 100, joined = true } = {}) => {
  const life = new Life(cols, rows)
  life.joined = joined
  life.load(cells)
  return life
}

describe('rules', () => {
  test.each(known.patterns)('$name repeats as in the Python version', ({ cells, period, shift }) => {
    const start = cells.map(([r, c]) => [35 + r, 50 + c] as Cell)
    const life = board(start)
    evolve(life, period)
    expect(sorted(life.alive())).toEqual(sorted(start.map(([r, c]) => [r + shift[0], c + shift[1]] as Cell)))
  })

  test('a crowded board ends exactly as in the Python version', () => {
    const { rows, columns, generations, start, end } = known.soup
    const life = board(start as unknown as Cell[], { rows, cols: columns })
    evolve(life, generations)
    expect(sorted(life.alive())).toEqual(end)
    expect(life.population).toBe(end.length)
    expect(life.generation).toBe(generations)
  })
})

describe('edges', () => {
  const topRow: Cell[] = [[0, 9], [0, 10], [0, 11]]

  test('joined edges continue on the opposite side', () => {
    const life = board(topRow)
    life.step()
    expect(sorted(life.alive())).toEqual([[0, 10], [1, 10], [74, 10]])
  })

  test('walls count as dead cells', () => {
    const life = board(topRow, { joined: false })
    life.step()
    expect(sorted(life.alive())).toEqual([[0, 10], [1, 10]])
  })

  test.each([[0, 0], [0, 99], [74, 0], [74, 99]])('a block across corner %i,%i lives only with joined edges', (row, col) => {
    const block: Cell[] = [[row, col], [(row + 1) % 75, col], [row, (col + 1) % 100], [(row + 1) % 75, (col + 1) % 100]]
    const crosses = row === 74 || col === 99
    const joined = board(block)
    joined.step()
    expect(joined.population).toBe(4)
    const walls = board(block, { joined: false })
    walls.step()
    expect(walls.population).toBe(crosses ? 0 : 4)
  })
})

describe('editing', () => {
  test('drawing the same cell twice counts it once', () => {
    const life = board([])
    life.set(3, 4, true)
    life.set(3, 4, true)
    expect(life.population).toBe(1)
    life.set(3, 4, false)
    life.set(3, 4, false)
    expect(life.population).toBe(0)
  })

  test('cells outside the board are ignored', () => {
    const life = board([[-1, 0], [0, -1], [75, 0], [0, 100]])
    expect(life.population).toBe(0)
  })

  test('loading replaces the board and its generation', () => {
    const life = board([[1, 1]])
    life.step()
    life.load([[2, 2]], 12)
    expect(sorted(life.alive())).toEqual([[2, 2]])
    expect(life.generation).toBe(12)
  })
})

describe('ages and trails', () => {
  test('survivors get older and newborns start at 1', () => {
    const life = board([[10, 9], [10, 10], [10, 11]])
    evolve(life, 2)
    expect(life.age[10 * 100 + 10]).toBe(3)
    expect(life.age[10 * 100 + 9]).toBe(1)
  })

  test('age stops at 255 instead of returning to zero', () => {
    const life = board([[10, 10], [10, 11], [11, 10], [11, 11]])
    evolve(life, 300)
    expect(life.age[10 * 100 + 10]).toBe(255)
  })

  test('a dead cell leaves a trail that disappears', () => {
    const life = board([[10, 10]])
    life.step()
    expect(life.trail[10 * 100 + 10]).toBe(TRAIL)
    evolve(life, TRAIL)
    expect(life.trail[10 * 100 + 10]).toBe(0)
  })
})
