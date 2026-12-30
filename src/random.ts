import type { Life } from './life'
import { centered, flip, PATTERNS, turn } from './patterns'

export const MAX_SEED = 999_999
const SCATTERED = 120
const SCATTER = PATTERNS.filter((p) => p.id !== 'glider-gun')

export const newSeed = () => Math.floor(Math.random() * (MAX_SEED + 1))

/** Random numbers that repeat for the same seed (the mulberry32 method). */
function generator(seed: number): () => number {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

export function fillRandom(life: Life, seed: number, density: number): void {
  const random = generator(seed)
  life.clear()
  for (let row = 0; row < life.rows; row++) {
    for (let col = 0; col < life.cols; col++) {
      if (random() < density) life.set(row, col, true)
    }
  }
}

export function scatterPatterns(life: Life, seed: number): void {
  const random = generator(seed)
  const below = (limit: number) => Math.floor(random() * limit)
  life.clear()
  for (let i = 0; i < SCATTERED; i++) {
    let cells = SCATTER[below(SCATTER.length)].cells
    for (let turns = below(4); turns > 0; turns--) cells = turn(cells)
    if (below(2)) cells = flip(cells)
    // Kept away from the edges, so every pattern fits
    for (const [row, col] of centered(cells, 8 + below(life.rows - 16), 8 + below(life.cols - 16))) life.set(row, col, true)
  }
}
