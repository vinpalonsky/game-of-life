import { describe, expect, test } from 'vitest'
import { boardFromLink, decodeBoard, encodeBoard, LINK_LIMIT, shareLink } from '../../src/codec'
import { Life, type Cell } from '../../src/life'
import { fillRandom } from '../../src/random'

const page = 'https://example.test/game/?x=1#old'
const make = (cells: Cell[], generation = 0) => {
  const life = new Life()
  life.load(cells, generation)
  return life
}

test('a board survives the round trip', () => {
  const life = make([[0, 0], [0, 1], [5, 511], [319, 0], [319, 511]], 77)
  life.joined = false
  const board = decodeBoard(encodeBoard(life))!
  expect(board).toMatchObject({ generation: 77, joined: false })
  expect(board.cells).toEqual([...life.alive()])
})

test('a crowded random board survives the round trip', () => {
  const life = new Life()
  fillRandom(life, 3, 0.5)
  expect(decodeBoard(encodeBoard(life))!.cells).toEqual([...life.alive()])
})

test('an empty board survives the round trip', () => {
  expect(decodeBoard(encodeBoard(make([])))).toEqual({ joined: true, generation: 0, rule: 'B3/S23', cells: [] })
})

describe('links', () => {
  test('the board stays after the #, which browsers do not send to the server', () => {
    const link = shareLink(make([[10, 10], [10, 11]]), page)!
    const url = new URL(link)
    expect(url.search).toBe('')
    expect(url.hash).toMatch(/^#board=[a-z0-9-]+$/)
    expect(boardFromLink(url.hash)!.cells).toEqual([[10, 10], [10, 11]])
  })

  test('a board too large for a link gives no link', () => {
    const life = new Life()
    fillRandom(life, 1, 0.5)
    expect(encodeBoard(life).length).toBeGreaterThan(LINK_LIMIT)
    expect(shareLink(life, page)).toBeNull()
  })
})

test.each([
  '', 'hello', '1-j-0-0-0', '2-j-0-0-0-o', '1-x-0-0-0-o', '1-j--1-0-0-o', '1-j-0-400-0-o', '1-j-0-0-600-o',
  '1-j-0-0-0-513o', '1-j-0-319-0-2no', '1-j-0-0-0-99999999999999999999o', '1-j-0-0-0-o<script>', '1-j-0-0-0-3', '1-j-1e9-0-0-o',
])('damaged text %j is refused', (text) => {
  expect(decodeBoard(text)).toBeNull()
})
