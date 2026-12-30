import { describe, expect, test } from 'vitest'
import { COLS, ROWS, type Cell } from '../../src/life'
import { flip, PATTERNS, turn } from '../../src/patterns'
import { readRle, writeRle } from '../../src/rle'

const GLIDER: Cell[] = [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]]
const cellsOf = (text: string) => {
  const result = readRle(text)
  return 'cells' in result ? result.cells : result.problem
}

describe('reading', () => {
  test('a complete file, with its name', () => {
    const text = '#N Glider\n#O Richard K. Guy\n#C www.conwaylife.com/wiki/Glider\nx = 3, y = 3, rule = B3/S23\nbob$2bo$3o!\nignored notes'
    expect(readRle(text)).toEqual({ name: 'Glider', rule: 'B3/S23', cells: GLIDER })
  })

  test('only the cells, without a header', () => {
    expect(readRle('bo$2bo$3o!')).toEqual({ name: null, rule: null, cells: GLIDER })
  })

  test('Windows line endings, spaces and lines cut anywhere', () => {
    expect(cellsOf('  x = 3 , y = 3\r\nbo$2\r\nbo$ 3\r\no!\r\n')).toEqual(GLIDER)
  })

  test.each(['x = 3, y = 3, rule = B3/S23 bo$2bo$3o!', 'x = 3, y = 3 bo$2bo$3o!', 'x=3,y=3,rule=B3/S23:T9,9 bo$2bo$3o!'])(
    'pasted without line breaks: %s', (text) => {
      expect(cellsOf(text)).toEqual(GLIDER)
    })

  test('empty space around the pattern is removed', () => {
    expect(cellsOf('x = 9, y = 9\n4$5bo$6bo$4b3o!')).toEqual(GLIDER)
  })

  test.each([['23/3', 'B3/S23'], ['Life', 'B3/S23'], ['b36/s23', 'B36/S23'], ['B2/S:T9,9', 'B2/S']])('the rule %s is %s', (text, rule) => {
    expect(readRle(`x = 3, y = 3, rule = ${text}\nbo$2bo$3o!`)).toEqual({ name: null, rule, cells: GLIDER })
  })
})

describe('refusing', () => {
  test.each([['WireWorld', 'rules'], ['B3/S23History', 'rules'], ['B0/S', 'flashes']])('the rule %s: %s', (rule, problem) => {
    expect(cellsOf(`x = 1, y = 1, rule = ${rule}\no!`)).toBe(problem)
  })

  test.each([
    ['', 'nothing'], ['   \n', 'nothing'],
    ['hello', 'damaged'], ['<b>o!</b>', 'damaged'], ['bo$2bo$3o', 'unfinished'], ['3!', 'damaged'], ['x = 3, y = 3\n', 'unfinished'],
    ['!', 'empty'], ['5b$3b!', 'empty'],
    [`${COLS + 1}o!`, 'large'], [`o${ROWS}$o!`, 'large'], ['99999999999999999999o!', 'large'], ['o99999999999999999999$o!', 'large'],
  ])('%j is %s', (text, problem) => {
    expect(cellsOf(text)).toBe(problem)
  })

  test('a very long text is refused quickly', () => {
    const start = performance.now()
    expect(cellsOf('o$'.repeat(3_000_000) + '!')).toBe('large')
    expect(performance.now() - start).toBeLessThan(500)
  })
})

test('a file just under the size limit is read', () => {
  const dead = 'b$'.repeat(499_000)
  expect(cellsOf(`${dead}o!`)).toEqual([[0, 0]])
})

describe('writing', () => {
  test('a glider, placed anywhere', () => {
    expect(writeRle(GLIDER.map(([r, c]) => [r + 100, c + 200] as Cell))).toBe('x = 3, y = 3, rule = B3/S23\nbo$2bo$3o!\n')
  })

  test('the rules are included', () => {
    expect(writeRle([[0, 0]], 'B36/S23')).toBe('x = 1, y = 1, rule = B36/S23\no!\n')
  })

  test('empty rows are counted', () => {
    expect(writeRle([[0, 0], [3, 0]])).toBe('x = 1, y = 4, rule = B3/S23\no3$o!\n')
  })

  test('lines stay within the 70 characters the format allows', () => {
    const cells = Array.from({ length: 300 }, (_, i) => [i % 7, i * 1.5 | 0] as Cell).sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const text = writeRle(cells)
    expect(Math.max(...text.split('\n').map((line) => line.length))).toBeLessThanOrEqual(70)
    expect(cellsOf(text)).toEqual(cells)
  })

  test('every built-in pattern survives the round trip', () => {
    for (const { cells } of PATTERNS) expect(cellsOf(writeRle(cells))).toEqual(cells)
  })

  test('a completely full board survives, and can be turned and flipped', () => {
    const full: Cell[] = []
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) full.push([r, c])
    const read = cellsOf(writeRle(full)) as Cell[]
    expect(read).toHaveLength(ROWS * COLS)
    expect(flip(turn(read))).toHaveLength(ROWS * COLS)
  })
})
