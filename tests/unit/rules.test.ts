import { describe, expect, test } from 'vitest'
import { decodeBoard, encodeBoard } from '../../src/codec'
import { Life, type Cell } from '../../src/life'
import { fillRandom } from '../../src/random'
import { CONWAY, explain, flickers, nameOf, readRule, RULES } from '../../src/rules'

const make = (rule: string, cells: Cell[] = [], cols = 60, rows = 40) => {
  const life = new Life(cols, rows)
  life.rule = rule
  life.load(cells)
  return life
}

describe('reading rules', () => {
  test.each([
    ['B3/S23', 'B3/S23'], ['b36/s23', 'B36/S23'], ['B63S32', 'B36/S23'], ['S23/B36', 'B36/S23'], ['23/36', 'B36/S23'],
    ['B2/S', 'B2/S'], ['/2', 'B2/S'], ['B3/S012345678', 'B3/S012345678'], ['B33/S2233', 'B3/S23'], ['B36/S23:T100,50', 'B36/S23'],
    ['Life', 'B3/S23'], ['HighLife', 'B36/S23'],
  ])('%s is %s', (text, rule) => {
    expect(readRule(text)).toEqual({ rule })
  })

  test.each(['', '/', 'WireWorld', 'B3/S23History', 'B9/S23', 'B2-a/S12', 'B3', '<b>'])('%j is not a known rule', (text) => {
    expect(readRule(text)).toEqual({ problem: 'unknown' })
  })

  test.each(['B0/S', 'b0123/s8', '23/03'])('%s flashes and is refused', (text) => {
    expect(readRule(text)).toEqual({ problem: 'flashes' })
  })
})

test('every rule in the list is valid, unique and described', () => {
  expect(RULES[0].rule).toBe(CONWAY)
  expect(new Set(RULES.map((r) => r.rule)).size).toBe(RULES.length)
  for (const { rule, name, note } of RULES) {
    expect(readRule(rule)).toEqual({ rule })
    expect(nameOf(rule)).toBe(`${name}, ${rule}`)
    expect(note).toBeTruthy()
  }
  expect(nameOf('B45/S1')).toBe('B45/S1')
})

test('only rules with births at 1 or 2 neighbors are marked as flickering', () => {
  expect(RULES.filter((r) => flickers(r.rule)).map((r) => r.name)).toEqual(['Seeds'])
  expect(flickers('B1357/S1357')).toBe(true)
  expect(flickers('B3/S12')).toBe(false)
})

test('explains rules in words', () => {
  expect(explain(CONWAY)).toEqual(['A living cell stays alive with 2 or 3 living neighbors.', 'A dead cell comes alive with exactly 3.'])
  expect(explain('B2/S')).toEqual(['A living cell always dies.', 'A dead cell comes alive with exactly 2.'])
  expect(explain('B368/S012345678')).toEqual(['A living cell never dies.', 'A dead cell comes alive with 3, 6 or 8.'])
  expect(explain('B/S1')).toEqual(['A living cell stays alive with 1 living neighbor.', 'No dead cell ever comes alive.'])
})

describe('playing', () => {
  test.each([...RULES.map((r) => r.rule), 'B1357/S1357', 'B36/S125', 'B/S'])('%s matches a simple separate calculation', (rule) => {
    const [born, stays] = rule.slice(1).split('/S')
    for (const joined of [true, false]) {
      const life = make(rule)
      life.joined = joined
      fillRandom(life, 5, 0.3)
      let cells = new Set([...life.alive()].map(String))
      for (let i = 0; i < 6; i++) {
        const next = new Set<string>()
        for (let r = 0; r < 40; r++) for (let c = 0; c < 60; c++) {
          let n = 0
          for (const dr of [-1, 0, 1]) for (const dc of [-1, 0, 1]) {
            if (!dr && !dc) continue
            const near = joined ? [(r + dr + 40) % 40, (c + dc + 60) % 60] : [r + dr, c + dc]
            if (cells.has(String(near))) n++
          }
          if ((cells.has(`${r},${c}`) ? stays : born).includes(String(n))) next.add(`${r},${c}`)
        }
        cells = next
        life.step()
      }
      expect(new Set([...life.alive()].map(String))).toEqual(cells)
      expect(life.population).toBe(cells.size)
    }
  })

  test('HighLife’s replicator copies itself in 12 generations', () => {
    const replicator: Cell[] = [[0, 2], [0, 3], [0, 4], [1, 1], [1, 4], [2, 0], [2, 4], [3, 0], [3, 3], [4, 0], [4, 1], [4, 2]]
    const life = make('B36/S23', replicator.map(([r, c]) => [r + 15, c + 25]))
    for (let i = 0; i < 12; i++) life.step()
    expect(life.population).toBe(24)
  })
})

describe('boards remember their rules', () => {
  test.each(['B36/S23', 'B2/S', 'B/S', 'B3/S012345678'])('%s', (rule) => {
    const text = encodeBoard(make(rule, [[1, 1], [1, 2]]))
    expect(text).toMatch(/^[a-z0-9-]+$/)
    expect(decodeBoard(text)).toEqual({ joined: true, generation: 0, rule, cells: [[1, 1], [1, 2]] })
  })

  test('Conway’s boards keep the original format, so older links and saves still open', () => {
    expect(encodeBoard(make(CONWAY, [[1, 1]]))).toBe('1-j-0-1-1-o')
    expect(decodeBoard('1-j-0-1-1-o')).toMatchObject({ rule: CONWAY })
  })

  test.each(['2-b0s23-j-0-1-1-o', '2-b9s-j-0-1-1-o', '2-b3-j-0-1-1-o', '2-j-0-1-1-o', '1-b3s23-j-0-1-1-o'])('%s is refused', (text) => {
    expect(decodeBoard(text)).toBeNull()
  })
})
