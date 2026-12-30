export interface SavedBoard { name: string; board: string }
export interface Settings {
  theme: 'auto' | 'light' | 'dark'
  speed: number
  edges: 'joined' | 'walls'
  start: 'patterns' | 'cells'
  density: number
  shortcuts: boolean
  guideSeen: boolean
}

export const SPEEDS = { min: 1, max: 60 }
export const DENSITIES = { min: 5, max: 60 }
export const DEFAULTS: Settings = {
  theme: 'auto', speed: 8, edges: 'joined', start: 'patterns', density: 25, shortcuts: true, guideSeen: false,
}

const LAST = 'game-of-life:last'
const BOARDS = 'game-of-life:boards'
const SETTINGS = 'game-of-life:settings'

const within = (value: unknown, { min, max }: { min: number; max: number }) =>
  typeof value === 'number' && value >= min && value <= max

const VALID: { [K in keyof Settings]: (value: unknown) => boolean } = {
  theme: (v) => v === 'auto' || v === 'light' || v === 'dark',
  speed: (v) => within(v, SPEEDS),
  edges: (v) => v === 'joined' || v === 'walls',
  start: (v) => v === 'patterns' || v === 'cells',
  density: (v) => within(v, DENSITIES),
  shortcuts: (v) => typeof v === 'boolean',
  guideSeen: (v) => typeof v === 'boolean',
}

/** Keeps boards and settings on this device. Everything still works if storage is blocked or full. */
export class Store {
  settings: Settings
  private storage: Pick<Storage, 'getItem' | 'setItem'> | null

  constructor(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
    this.storage = storage
    const saved = this.read(SETTINGS) as Record<string, unknown> | null
    this.settings = { ...DEFAULTS }
    for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
      if (saved && VALID[key](saved[key])) Object.assign(this.settings, { [key]: saved[key] })
    }
  }

  set(changes: Partial<Settings>): void {
    Object.assign(this.settings, changes)
    this.write(SETTINGS, this.settings)
  }

  last(): string | null {
    const last = this.read(LAST)
    return typeof last === 'string' ? last : null
  }

  saveLast(board: string): boolean {
    return this.write(LAST, board)
  }

  boards(): SavedBoard[] {
    const saved = this.read(BOARDS)
    if (!Array.isArray(saved)) return []
    return saved.filter((b) => typeof b?.name === 'string' && typeof b?.board === 'string')
  }

  add(name: string, board: string): boolean {
    return this.write(BOARDS, [{ name, board }, ...this.boards().filter((b) => b.name !== name)])
  }

  remove(name: string): boolean {
    return this.write(BOARDS, this.boards().filter((b) => b.name !== name))
  }

  private read(key: string): unknown {
    try {
      return JSON.parse(this.storage?.getItem(key) ?? 'null')
    } catch {
      return null
    }
  }

  private write(key: string, value: unknown): boolean {
    if (!this.storage) return false
    try {
      this.storage.setItem(key, JSON.stringify(value))
      return true
    } catch {
      return false
    }
  }
}
