import type { Cell } from './life'

export interface Pattern { id: string; name: string; note: string; cells: readonly Cell[] }

const pattern = (id: string, name: string, note: string, ...rows: string[]): Pattern => ({
  id,
  name,
  note,
  cells: rows.flatMap((line, row) => [...line].flatMap((mark, col) => (mark === 'O' ? [[row, col] as const] : []))),
})

export const PATTERNS: readonly Pattern[] = [
  pattern('glider', 'Glider', 'Travels diagonally forever', '.O.', '..O', 'OOO'),
  pattern('glider-gun', 'Glider gun', 'Fires a glider every 30 generations',
    '........................O...........',
    '......................O.O...........',
    '............OO......OO............OO',
    '...........O...O....OO............OO',
    'OO........O.....O...OO..............',
    'OO........O...O.OO....O.O...........',
    '..........O.....O.......O...........',
    '...........O...O....................',
    '............OO......................'),
  pattern('light-ship', 'Light spaceship', 'Travels sideways', 'O..O.', '....O', 'O...O', '.OOOO'),
  pattern('middle-ship', 'Middle spaceship', 'Travels sideways', '.OOOOO', 'O....O', '.....O', 'O...O.', '..O...'),
  pattern('heavy-ship', 'Heavy spaceship', 'Travels sideways', '.OOOOOO', 'O.....O', '......O', 'O....O.', '..OO...'),
  pattern('blinker', 'Blinker', 'Turns every generation', 'OOO'),
  pattern('toad', 'Toad', 'Repeats every 2 generations', '.OOO', 'OOO.'),
  pattern('pulsar', 'Pulsar', 'Repeats every 3 generations',
    '..OOO...OOO..', '.............', 'O....O.O....O', 'O....O.O....O', 'O....O.O....O', '..OOO...OOO..', '.............',
    '..OOO...OOO..', 'O....O.O....O', 'O....O.O....O', 'O....O.O....O', '.............', '..OOO...OOO..'),
  pattern('pentadecathlon', 'Pentadecathlon', 'Repeats every 15 generations',
    'OOO', '.O.', '.O.', 'OOO', '...', 'OOO', 'OOO', '...', 'OOO', '.O.', '.O.', 'OOO'),
  pattern('r-pentomino', 'R-pentomino', 'Five cells that grow into chaos', '.OO', 'OO.', '.O.'),
  pattern('acorn', 'Acorn', 'Seven cells that grow for thousands of generations', '.O.....', '...O...', 'OO..OOO'),
  pattern('diehard', 'Diehard', 'Disappears after 130 generations', '......O.', 'OO......', '.O...OOO'),
  pattern('block', 'Block', 'Never changes', 'OO', 'OO'),
  pattern('beehive', 'Beehive', 'Never changes', '.OO.', 'O..O', '.OO.'),
  pattern('loaf', 'Loaf', 'Never changes', '.OO.', 'O..O', '.O.O', '..O.'),
]

export function sizeOf(cells: readonly Cell[]): { rows: number; cols: number } {
  let rows = 0
  let cols = 0
  for (const [row, col] of cells) {
    rows = Math.max(rows, row + 1)
    cols = Math.max(cols, col + 1)
  }
  return { rows, cols }
}

/** A quarter turn clockwise. */
export function turn(cells: readonly Cell[]): Cell[] {
  const { rows } = sizeOf(cells)
  return cells.map(([row, col]) => [col, rows - 1 - row])
}

export function flip(cells: readonly Cell[]): Cell[] {
  const { cols } = sizeOf(cells)
  return cells.map(([row, col]) => [row, cols - 1 - col])
}

export function centered(cells: readonly Cell[], row: number, col: number): Cell[] {
  const { rows, cols } = sizeOf(cells)
  const top = row - Math.floor(rows / 2)
  const left = col - Math.floor(cols / 2)
  return cells.map(([r, c]) => [top + r, left + c])
}
