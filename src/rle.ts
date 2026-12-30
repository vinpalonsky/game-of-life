import { COLS, ROWS, type Cell } from './life'
import { CONWAY, readRule } from './rules'

export type RleProblem = 'nothing' | 'damaged' | 'unfinished' | 'empty' | 'large' | 'rules' | 'flashes'
/** The rule is null when the text does not name one. */
export interface RlePattern { name: string | null; rule: string | null; cells: Cell[] }

export const RLE_LIMIT = 1_000_000
const LINE = 70

/**
 * Reads RLE, the text format of most Game of Life programs: "3o" is three living cells, "2b" two dead ones,
 * "$" ends a row and "!" ends the pattern. Empty space around the pattern is removed.
 */
export function readRle(text: string): RlePattern | { problem: RleProblem } {
  if (text.length > RLE_LIMIT) return { problem: 'large' }
  let name: string | null = null
  let ruleText: string | null = null
  let body = ''
  for (const raw of text.split(/\r\n|\r|\n/)) {
    const line = raw.trim()
    const header = /^x\s*=\s*\d+\s*,\s*y\s*=\s*\d+(?:\s*,\s*rule\s*=\s*(\S+))?/i.exec(line)
    if (line.startsWith('#')) {
      if (/^#N\s/.test(line)) name = line.slice(2).trim() || null
    } else {
      if (header) ruleText = header[1] ?? null
      // Text copied without line breaks has cells right after the header
      body += header ? line.slice(header[0].length) : line
      // Everything after the end is notes
      if (line.includes('!')) break
    }
  }

  if (!text.trim()) return { problem: 'nothing' }
  const read = ruleText === null ? { rule: null } : readRule(ruleText)
  if ('problem' in read) return { problem: read.problem === 'flashes' ? 'flashes' : 'rules' }
  body = body.replace(/\s/g, '')
  const end = body.indexOf('!')
  if (end >= 0) body = body.slice(0, end)
  const rest = body.replace(/\d*[bo$]/gi, '')
  if (end < 0 ? /\D/.test(rest) : rest) return { problem: 'damaged' }
  if (end < 0) return { problem: 'unfinished' }

  const cells: Cell[] = []
  let row = 0
  let col = 0
  let [top, left, bottom, right] = [Infinity, Infinity, -1, -1]
  for (const [, digits, mark] of body.matchAll(/(\d*)([bo$])/gi)) {
    const count = digits ? Number(digits) : 1
    if (mark === '$') {
      row += count
      col = 0
    } else {
      if (mark !== 'b' && mark !== 'B' && count) {
        top = Math.min(top, row)
        left = Math.min(left, col)
        bottom = Math.max(bottom, row)
        right = Math.max(right, col + count - 1)
        // Checked before adding cells, so a small text cannot fill the memory
        if (bottom - top >= ROWS || right - left >= COLS) return { problem: 'large' }
        for (let i = 0; i < count; i++) cells.push([row, col + i])
      }
      col += count
    }
  }
  if (!cells.length) return { problem: 'empty' }
  return { name, rule: read.rule, cells: cells.map(([r, c]) => [r - top, c - left]) }
}

/** Writes living cells, ordered by row and column, as RLE. */
export function writeRle(cells: Iterable<Cell>, rule = CONWAY): string {
  const all = [...cells]
  let left = Infinity
  let right = 0
  for (const [, col] of all) {
    left = Math.min(left, col)
    right = Math.max(right, col)
  }
  const top = all.length ? all[0][0] : 0
  const parts: string[] = []
  const add = (count: number, mark: string) => { if (count) parts.push((count > 1 ? count : '') + mark) }

  let row = top
  let col = left
  let alive = 0
  for (const [r, c] of all) {
    if (r !== row || c !== col) {
      add(alive, 'o')
      alive = 0
      if (r !== row) {
        add(r - row, '$')
        row = r
        col = left
      }
      add(c - col, 'b')
    }
    alive++
    col = c + 1
  }
  add(alive, 'o')
  parts.push('!')

  const lines = ['']
  for (const part of parts) {
    if (lines[lines.length - 1].length + part.length > LINE) lines.push('')
    lines[lines.length - 1] += part
  }
  const size = all.length ? `x = ${right - left + 1}, y = ${row - top + 1}` : 'x = 0, y = 0'
  return `${size}, rule = ${rule}\n${lines.join('\n')}\n`
}
