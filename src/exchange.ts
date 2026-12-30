import type { Cell } from './life'
import { sizeOf } from './patterns'
import { CONWAY, nameOf } from './rules'
import { readRle, RLE_LIMIT, writeRle, type RleProblem } from './rle'

/** The rule is null when the text does not name one. */
export interface Imported { name: string; rule: string | null; cells: readonly Cell[] }
export interface ExchangeActions {
  /** The rules of the current board. */
  rule(): string
  place(pattern: Imported): void
  open(pattern: Imported): void
}

const PROBLEMS: Record<RleProblem, string> = {
  nothing: 'Paste a pattern or choose a file first.',
  damaged: 'This is not a pattern in RLE. Look for text like “bo$2bo$3o!”.',
  unfinished: 'The end is missing. Copy the whole pattern, up to the “!”.',
  empty: 'This pattern has no living cells.',
  large: 'This pattern is larger than the board, which has 512 × 320 cells.',
  rules: 'This pattern was made for a kind of rules this game cannot play. It plays rules written like B36/S23.',
  flashes: 'These rules bring empty space to life all at once, which can flash the whole board, so this game does not play them.',
}

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const numbers = new Intl.NumberFormat('en')

function describe(cells: readonly Cell[]): string {
  const { rows, cols } = sizeOf(cells)
  return `${cols} × ${rows}, ${numbers.format(cells.length)} living ${cells.length === 1 ? 'cell' : 'cells'}.`
}

/** The windows that import and export patterns as RLE text. */
export class Exchange {
  private importWindow = get<HTMLDialogElement>('import-dialog')
  private exportWindow = get<HTMLDialogElement>('export-dialog')
  private text = get<HTMLTextAreaElement>('import-text')
  private file = get<HTMLInputElement>('import-file')
  private exported = get<HTMLTextAreaElement>('export-text')
  private fileName = ''
  private generation = 0
  private actions: ExchangeActions

  constructor(actions: ExchangeActions) {
    this.actions = actions
    this.text.addEventListener('input', () => {
      this.fileName = ''
      this.file.value = ''
      this.check()
    })
    this.file.addEventListener('change', () => void this.readFile())
    get('import-place').addEventListener('click', () => this.place())
    get('import-open').addEventListener('click', () => this.use(actions.open))
    get('export-copy').addEventListener('click', () => void this.copy())
    get('export-download').addEventListener('click', () => this.download())
    for (const button of document.querySelectorAll<HTMLElement>('dialog [data-close]')) {
      button.addEventListener('click', () => button.closest('dialog')!.close())
    }
  }

  openImport(): void {
    this.importWindow.showModal()
    this.text.select()
  }

  openExport(cells: Iterable<Cell>, generation: number, rule: string): void {
    this.exported.value = writeRle(cells, rule)
    this.generation = generation
    const { 1: cols, 2: rows } = /^x = (\d+), y = (\d+)/.exec(this.exported.value)!
    get('export-size').textContent = `All living cells, ${cols} × ${rows}. Other Game of Life sites and programs can open this.`
    get('export-result').textContent = ''
    this.exportWindow.showModal()
  }

  /** Says what the text contains. Returns null if it cannot be used. */
  private check(): Imported | null {
    const result = readRle(this.text.value)
    const status = get('import-result')
    if ('problem' in result) {
      status.textContent = PROBLEMS[result.problem]
      return null
    }
    const name = (result.name ?? this.fileName).slice(0, 40) || 'Imported pattern'
    const { rule, cells } = result
    status.textContent = `${name}: ${describe(cells)}${rule && rule !== CONWAY ? ` Rules: ${nameOf(rule)}.` : ''}`
    return { name, rule, cells }
  }

  private async readFile(): Promise<void> {
    const file = this.file.files?.[0]
    if (!file) return
    if (file.size > RLE_LIMIT) {
      this.text.value = ''
      get('import-result').textContent = 'This file is too large to be a pattern for this board.'
      return
    }
    try {
      this.text.value = await file.text()
      this.fileName = file.name.replace(/\.\w+$/, '')
      this.check()
    } catch {
      get('import-result').textContent = 'The file could not be read. Choose it again, or paste its text.'
    }
  }

  /** A pattern would behave differently under the rules of another board. */
  private place(): void {
    const rule = this.check()?.rule
    const current = this.actions.rule()
    if (!rule || rule === current) return this.use(this.actions.place)
    get('import-result').textContent = `This pattern needs ${nameOf(rule)}, but your board plays ${nameOf(current)}. Open it as a new board instead.`
  }

  private use(action: (pattern: Imported) => void): void {
    const pattern = this.check()
    if (!pattern) return this.text.focus()
    this.importWindow.close()
    this.text.value = ''
    this.file.value = ''
    this.fileName = ''
    get('import-result').textContent = ''
    action(pattern)
  }

  private async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.exported.value)
      get('export-result').textContent = 'Copied.'
    } catch {
      this.exported.focus()
      this.exported.select()
      get('export-result').textContent = 'Your browser did not allow it. Copy the selected text yourself.'
    }
  }

  private download(): void {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([this.exported.value], { type: 'text/plain' }))
    link.download = `game-of-life-generation-${this.generation}.rle`
    link.click()
    // Later, because some browsers start reading the file after the click
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    get('export-result').textContent = 'The file is in your downloads.'
  }
}
