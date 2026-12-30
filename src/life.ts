import { CONWAY, outcomes } from './rules'

export const COLS = 512
export const ROWS = 320
/** How many generations a dead cell keeps fading. */
export const TRAIL = 12

export type Cell = readonly [row: number, col: number]

export class Life {
  readonly cols: number
  readonly rows: number
  /** Generations each living cell has lived, up to 255. Zero means dead. */
  age: Uint8Array
  /** Counts down from TRAIL after a cell dies. */
  trail: Uint8Array
  /** Joined edges continue on the opposite side. Otherwise, everything outside is dead. */
  joined = true
  generation = 0
  population = 0
  private nextAge: Uint8Array
  private currentRule = CONWAY
  private lives = outcomes(CONWAY)

  constructor(cols = COLS, rows = ROWS) {
    this.cols = cols
    this.rows = rows
    this.age = new Uint8Array(cols * rows)
    this.nextAge = new Uint8Array(cols * rows)
    this.trail = new Uint8Array(cols * rows)
  }

  get rule(): string {
    return this.currentRule
  }

  set rule(rule: string) {
    this.currentRule = rule
    this.lives = outcomes(rule)
  }

  isAlive(row: number, col: number): boolean {
    return this.contains(row, col) && this.age[row * this.cols + col] > 0
  }

  contains(row: number, col: number): boolean {
    return row >= 0 && row < this.rows && col >= 0 && col < this.cols
  }

  set(row: number, col: number, alive: boolean): void {
    if (!this.contains(row, col) || this.isAlive(row, col) === alive) return
    const i = row * this.cols + col
    this.age[i] = alive ? 1 : 0
    this.trail[i] = 0
    this.population += alive ? 1 : -1
  }

  clear(): void {
    this.age.fill(0)
    this.trail.fill(0)
    this.population = 0
    this.generation = 0
  }

  load(cells: Iterable<Cell>, generation = 0): void {
    this.clear()
    for (const [row, col] of cells) this.set(row, col, true)
    this.generation = generation
  }

  *alive(): Generator<Cell> {
    for (let i = 0; i < this.age.length; i++) {
      if (this.age[i]) yield [Math.floor(i / this.cols), i % this.cols]
    }
  }

  step(): void {
    const { cols, rows, age, nextAge: next, trail, joined, lives } = this
    let population = 0

    for (let row = 0; row < rows; row++) {
      const here = row * cols
      const above = row > 0 ? here - cols : joined ? (rows - 1) * cols : -1
      const below = row < rows - 1 ? here + cols : joined ? 0 : -1
      // Living cells in one column of the three rows
      const count = (col: number) =>
        (above >= 0 && age[above + col] ? 1 : 0) + (age[here + col] ? 1 : 0) + (below >= 0 && age[below + col] ? 1 : 0)

      const first = count(0)
      let left = joined ? count(cols - 1) : 0
      let middle = first

      for (let col = 0; col < cols; col++) {
        const right = col < cols - 1 ? count(col + 1) : joined ? first : 0
        const i = here + col
        const lived = age[i]
        const neighbors = left + middle + right - (lived ? 1 : 0)

        if (lives[lived ? 9 + neighbors : neighbors]) {
          next[i] = lived < 255 ? lived + 1 : 255
          trail[i] = 0
          population++
        } else {
          next[i] = 0
          if (lived) trail[i] = TRAIL
          else if (trail[i]) trail[i]--
        }
        left = middle
        middle = right
      }
    }

    this.age = next
    this.nextAge = age
    this.population = population
    this.generation++
  }
}
