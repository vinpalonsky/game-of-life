import { COLS, ROWS, type Cell, type Life } from './life'
import { CONWAY, readRule } from './rules'

export interface Board { joined: boolean; generation: number; rule: string; cells: Cell[] }

/** Longer links get cut by some chat and mail apps. */
export const LINK_LIMIT = 8000
const LINK_KEY = '#board='

/**
 * A board as text that is safe inside links: version, edges, generation, top row, left column and cells.
 * Boards with other rules are version 2 and name them first. Conway's stay in version 1, which older pages can read.
 * Cells are runs, such as "3o" for three living cells, "2b" for two dead ones and "n" for a new row.
 */
export function encodeBoard(life: Life): string {
  let top = 0
  let left = life.cols
  let first = true
  for (const [row, col] of life.alive()) {
    if (first) top = row
    first = false
    left = Math.min(left, col)
  }
  if (first) left = 0

  let text = ''
  let run = 0
  let mark = ''
  const add = (next: string, count = 1) => {
    if (next !== mark) {
      if (run) text += (run > 1 ? run : '') + mark
      mark = next
      run = 0
    }
    run += count
  }

  let row = top
  let col = left
  for (const [r, c] of life.alive()) {
    if (r > row) {
      add('n', r - row)
      row = r
      col = left
    }
    if (c > col) add('b', c - col)
    add('o')
    col = c + 1
  }
  add('')
  const version = life.rule === CONWAY ? '1' : `2-${life.rule.replace('/', '').toLowerCase()}`
  return `${version}-${life.joined ? 'j' : 'w'}-${life.generation}-${top}-${left}-${text}`
}

/** Returns null unless the text is a complete board that fits. */
export function decodeBoard(text: string): Board | null {
  const parts = /^(?:1|2-(b[0-8]*s[0-8]*))-([jw])-(\d{1,9})-(\d{1,3})-(\d{1,3})-((?:\d{0,3}[bon])*)$/.exec(text)
  if (!parts) return null
  const read = readRule(parts[1] ?? CONWAY)
  if ('problem' in read) return null
  const left = Number(parts[5])
  let row = Number(parts[4])
  let col = left
  const cells: Cell[] = []

  for (const [, digits, mark] of parts[6].matchAll(/(\d*)([bon])/g)) {
    const count = digits ? Number(digits) : 1
    if (mark === 'n') {
      row += count
      col = left
    } else {
      if (mark === 'o') {
        if (row >= ROWS || col + count > COLS) return null
        for (let i = 0; i < count; i++) cells.push([row, col + i])
      }
      col += count
    }
    if (row >= ROWS || col > COLS) return null
  }
  if (row >= ROWS || left >= COLS) return null
  return { joined: parts[2] === 'j', generation: Number(parts[3]), rule: read.rule, cells }
}

/** Returns null when the board is too large for a link. */
export function shareLink(life: Life, page: string): string | null {
  const text = encodeBoard(life)
  if (text.length > LINK_LIMIT) return null
  const url = new URL(page)
  url.search = ''
  url.hash = LINK_KEY + text
  return url.href
}

export const isBoardLink = (hash: string) => hash.startsWith(LINK_KEY)

export function boardFromLink(hash: string): Board | null {
  return isBoardLink(hash) ? decodeBoard(hash.slice(LINK_KEY.length)) : null
}
