import { COLS, ROWS, type Cell, type Life } from './life'

export interface Board { joined: boolean; generation: number; cells: Cell[] }

/** Longer links get cut by some chat and mail apps. */
export const LINK_LIMIT = 8000
const LINK_KEY = '#board='

/**
 * A board as text that is safe inside links: version, edges, generation, top row, left column and cells.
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
  return `1-${life.joined ? 'j' : 'w'}-${life.generation}-${top}-${left}-${text}`
}

/** Returns null unless the text is a complete board that fits. */
export function decodeBoard(text: string): Board | null {
  const parts = /^1-([jw])-(\d{1,9})-(\d{1,3})-(\d{1,3})-((?:\d{0,3}[bon])*)$/.exec(text)
  if (!parts) return null
  const left = Number(parts[4])
  let row = Number(parts[3])
  let col = left
  const cells: Cell[] = []

  for (const [, digits, mark] of parts[5].matchAll(/(\d*)([bon])/g)) {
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
  return { joined: parts[1] === 'j', generation: Number(parts[2]), cells }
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
