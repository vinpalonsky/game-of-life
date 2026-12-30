import { describe, expect, test } from 'vitest'
import { Life, type Cell } from '../../src/life'
import { centered, flip, PATTERNS, sizeOf, turn } from '../../src/patterns'
import known from '../known-results.json'

const key = (cells: Iterable<Cell>) => [...cells].map((c) => c.join()).sort().join(' ')
const cellsOf = (id: string) => PATTERNS.find((p) => p.id === id)!.cells
const run = (cells: readonly Cell[], generations: number) => {
  const life = new Life()
  life.joined = false
  life.load(cells.map(([r, c]) => [r + 100, c + 100] as Cell))
  for (let i = 0; i < generations; i++) life.step()
  return life
}

test('ids are unique and every pattern has a name, a note and cells', () => {
  expect(new Set(PATTERNS.map((p) => p.id)).size).toBe(PATTERNS.length)
  for (const p of PATTERNS) expect(p.name && p.note && p.cells.length).toBeTruthy()
})

test('the nine original patterns are all included', () => {
  const variants = (cells: readonly Cell[]) => {
    const found = []
    let c = cells
    for (let i = 0; i < 4; i++) {
      found.push(key(c), key(flip(c)))
      c = turn(c)
    }
    return found
  }
  const all = new Set(PATTERNS.flatMap((p) => variants(p.cells)))
  for (const { name, cells } of known.patterns) {
    const top = Math.min(...cells.map((c) => c[0]))
    const left = Math.min(...cells.map((c) => c[1]))
    expect(all.has(key(cells.map(([r, c]) => [r - top, c - left] as Cell))), name).toBe(true)
  }
})

describe('patterns do what their notes say', () => {
  test.each([['block', 1], ['beehive', 1], ['loaf', 1], ['blinker', 2], ['toad', 2], ['pulsar', 3], ['pentadecathlon', 15]])(
    '%s returns after %i generations', (id, period) => {
      expect(key(run(cellsOf(id), period).alive())).toBe(key(run(cellsOf(id), 0).alive()))
    })

  test('the glider gun fires a new glider every 30 generations', () => {
    const gun = cellsOf('glider-gun')
    expect(gun).toHaveLength(36)
    expect(run(gun, 30).population).toBe(41)
    expect(run(gun, 60).population).toBe(46)
  })

  test('diehard disappears after exactly 130 generations', () => {
    expect(run(cellsOf('diehard'), 129).population).toBeGreaterThan(0)
    expect(run(cellsOf('diehard'), 130).population).toBe(0)
  })
})

test('four turns or two flips return to the start', () => {
  const gun = cellsOf('glider-gun')
  expect(key(turn(turn(turn(turn(gun)))))).toBe(key(gun))
  expect(key(flip(flip(gun)))).toBe(key(gun))
  expect(sizeOf(turn(gun))).toEqual({ rows: sizeOf(gun).cols, cols: sizeOf(gun).rows })
})

test('a pattern is placed around the chosen cell', () => {
  expect(key(centered(cellsOf('blinker'), 10, 20))).toBe(key([[10, 19], [10, 20], [10, 21]]))
})
