import { cellAt, fit, keepOnBoard, lineBetween, pan, zoomAt, type Camera, type Size } from './camera'
import { stepsDue } from './clock'
import { boardFromLink, decodeBoard, encodeBoard, isBoardLink, shareLink, type Board } from './codec'
import { Exchange } from './exchange'
import { Guide } from './guide'
import { listenToPointers } from './input'
import { Life, type Cell } from './life'
import { centered, flip, PATTERNS, sizeOf, turn } from './patterns'
import { fillRandom, MAX_SEED, newSeed, scatterPatterns } from './random'
import { Renderer } from './render'
import { CONWAY, explain, flickers, nameOf, readRule, RULES } from './rules'
import { Store, type Settings } from './store'
import { PALETTES } from './theme'

type Tool = 'draw' | 'erase' | 'move'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const numbers = new Intl.NumberFormat('en')
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)')
const darkDevice = matchMedia('(prefers-color-scheme: dark)')

const board = get<HTMLCanvasElement>('board')
const panel = get('panel')
const start = get<HTMLSelectElement>('start')
const density = get<HTMLInputElement>('density')
const seed = get<HTMLInputElement>('seed')
const speed = get<HTMLInputElement>('speed')
const rule = get<HTMLSelectElement>('rule')
const ruleText = get<HTMLInputElement>('rule-text')
const edges = get<HTMLSelectElement>('edges')
const theme = get<HTMLSelectElement>('theme')
const shortcuts = get<HTMLInputElement>('shortcuts')
const saveName = get<HTMLInputElement>('save-name')

const life = new Life()
const renderer = new Renderer(board)
const store = new Store(deviceStorage())

let size: Size = { width: 0, height: 0 }
let camera: Camera = fit({ width: 1, height: 1 }, life)
let opened = false
let playing = false
let tool: Tool = 'draw'
/** The pattern being placed. Only patterns from the library have an id. */
let stamp: { id?: string; name: string; cells: readonly Cell[] } | null = null
let pointer: Cell | null = null
let cursor: Cell | null = null
/** The board as it was when the current run started, and whether it was edited since. */
let runStart: string | null = null
let edited = true
let paintAlive = true
let stroke: { row: number; col: number; was: boolean }[] = []

function deviceStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

// ---------- Drawing ----------

let frameAsked = false
let lastFrame = 0
let timeLeft = 0

function redraw(): void {
  if (frameAsked) return
  frameAsked = true
  requestAnimationFrame(showFrame)
}

function showFrame(now: number): void {
  frameAsked = false
  if (playing) {
    const due = stepsDue(timeLeft, lastFrame ? now - lastFrame : 0, store.settings.speed)
    timeLeft = due.left
    for (let i = 0; i < due.steps; i++) life.step()
    lastFrame = now
  }
  draw()
  if (playing) redraw()
}

function draw(): void {
  const ghostAt = pointer ?? cursor
  renderer.draw({
    life,
    camera,
    size,
    palette: palette(),
    trails: !lessMotion.matches,
    ghost: stamp && ghostAt ? centered(stamp.cells, ...ghostAt) : [],
    cursor,
  })
  get('generation').textContent = numbers.format(life.generation)
  get('population').textContent = numbers.format(life.population)
  get('cells-word').textContent = life.population === 1 ? 'living cell' : 'living cells'
}

function palette() {
  const { theme } = store.settings
  return PALETTES[theme === 'dark' || (theme === 'auto' && darkDevice.matches) ? 'dark' : 'light']
}

function look(next: Camera): void {
  camera = keepOnBoard(next, size, life)
  const bar = [1, 5, 10, 50, 100].find((cells) => cells * camera.scale >= 44) ?? 100
  get('scale-text').textContent = bar === 1 ? '1 cell' : `${bar} cells`
  get('scale-bar').style.width = `${bar * camera.scale}px`
  redraw()
}

/** Shows all living cells, without going too close or too far. */
function lookAtCells(): void {
  let [top, left, bottom, right] = [life.rows, life.cols, 0, 0]
  for (const [row, col] of life.alive()) {
    top = Math.min(top, row)
    left = Math.min(left, col)
    bottom = Math.max(bottom, row + 1)
    right = Math.max(right, col + 1)
  }
  if (!life.population) return look({ row: life.rows / 2, col: life.cols / 2, scale: 14 })
  const scale = Math.min(size.width / (right - left + 12), size.height / (bottom - top + 12), 18)
  look({ row: (top + bottom) / 2, col: (left + right) / 2, scale })
}

function zoom(factor: number): void {
  look(zoomAt(camera, size, size.width / 2, size.height / 2, factor))
}

// ---------- Messages ----------

let toastTimer = 0

function announce(text: string): void {
  get('announcer').textContent = text
}

function toast(text: string, action?: { label: string; run: () => void }): void {
  const button = get<HTMLButtonElement>('toast-action')
  get('toast-text').textContent = text
  button.hidden = !action
  button.textContent = action?.label ?? ''
  button.onclick = () => {
    hideToast()
    action?.run()
  }
  get('toast').classList.add('shown')
  clearTimeout(toastTimer)
  const hide = () => {
    // Stays while someone is about to use it
    if (get('toast').matches(':hover, :focus-within')) toastTimer = window.setTimeout(hide, 2_000)
    else hideToast()
  }
  toastTimer = window.setTimeout(hide, action ? 10_000 : 6_000)
}

function hideToast(): void {
  get('toast').classList.remove('shown')
  get('toast-action').hidden = true
}

// ---------- Running ----------

function rememberStart(): void {
  if (!edited) return
  runStart = encodeBoard(life)
  edited = false
  get<HTMLButtonElement>('back').disabled = false
}

function play(on: boolean): void {
  if (on === playing) return
  playing = on
  if (on) {
    rememberStart()
    lastFrame = 0
    timeLeft = 0
    guide.did('play')
  } else {
    keepBoard()
  }
  const button = get('play')
  button.querySelector('use')!.setAttribute('href', on ? '#i-pause' : '#i-play')
  button.querySelector('span')!.textContent = on ? 'Pause' : 'Play'
  announce(on ? 'Playing' : `Paused at generation ${life.generation}, ${life.population} living cells`)
  redraw()
}

function next(): void {
  play(false)
  rememberStart()
  life.step()
  keepBoardSoon()
  announce(`Generation ${life.generation}, ${life.population} living cells`)
  guide.did('next')
  redraw()
}

function restart(): void {
  const saved = runStart && decodeBoard(runStart)
  if (!saved) return
  play(false)
  show(saved)
  edited = false
  announce(`Returned to generation ${life.generation}`)
}

// ---------- Changing the board ----------

let keepTimer = 0

function keepBoard(): void {
  clearTimeout(keepTimer)
  // A tab that was never shown has not loaded the visitor's board yet
  if (!opened) return
  store.saveLast(encodeBoard(life))
}

function keepBoardSoon(): void {
  clearTimeout(keepTimer)
  keepTimer = window.setTimeout(keepBoard, 1000)
}

function changed(): void {
  if (!playing) edited = true
  keepBoardSoon()
  redraw()
}

function show(saved: Board): void {
  setRule(saved.rule)
  life.load(saved.cells, saved.generation)
  setEdges(saved.joined ? 'joined' : 'walls')
  changed()
}

/** Replaces the whole board, with a way back if it had something on it. */
function replace(message: string, change: () => void): void {
  const before = life.population ? encodeBoard(life) : null
  const { speed } = store.settings
  play(false)
  change()
  changed()
  toast(message + slowed(speed), before ? { label: 'Undo', run: () => { play(false); show(decodeBoard(before)!) } } : undefined)
}

function randomBoard(number: number): void {
  seed.value = String(number)
  replace(`Board ${number} is ready. Press Play.`, () => {
    if (store.settings.start === 'cells') fillRandom(life, number, store.settings.density / 100)
    else scatterPatterns(life, number)
  })
  // Close up, the view could land on an empty area
  if (camera.scale > 6) look({ row: life.rows / 2, col: life.cols / 2, scale: 5 })
}

function setCell(row: number, col: number, alive: boolean): void {
  if (!life.contains(row, col) || life.isAlive(row, col) === alive) return
  stroke.push({ row, col, was: !alive })
  life.set(row, col, alive)
}

function placeAt(cell: Cell): void {
  if (!stamp) return
  let outside = false
  for (const [row, col] of centered(stamp.cells, ...cell)) {
    if (life.contains(row, col)) life.set(row, col, true)
    else outside = true
  }
  if (outside) toast('Part of it did not fit on the board and was left out.')
  announce(`${stamp.name} placed`)
  guide.did('draw')
  changed()
}

// ---------- Tools ----------

const HINTS: Record<Tool, string> = {
  draw: 'Drag on the board to draw.',
  erase: 'Drag over cells to erase them.',
  move: 'Drag to move around the board.',
}

function choose(next: Tool): void {
  tool = next
  stamp = null
  showTool()
}

/** Starts placing a pattern, zooming out if it would not fit in the view. */
function hold(pattern: NonNullable<typeof stamp>): void {
  stamp = pattern
  showTool()
  const { rows, cols } = sizeOf(pattern.cells)
  const scale = Math.min(size.width / (cols + 4), size.height / (rows + 4))
  if (scale < camera.scale) look({ ...camera, scale })
}

function showTool(): void {
  board.dataset.tool = stamp ? 'place' : tool
  get('hint').textContent = stamp ? `${stamp.name}: choose a place on the board.` : HINTS[tool]
  get('placing').hidden = !stamp
  for (const button of document.querySelectorAll<HTMLElement>('[data-tool]')) {
    if (button !== board) button.setAttribute('aria-pressed', String(!stamp && button.dataset.tool === tool))
  }
  for (const button of document.querySelectorAll<HTMLElement>('[data-pattern]')) {
    button.setAttribute('aria-pressed', String(stamp?.id === button.dataset.pattern))
  }
  redraw()
}

function changeStamp(change: (cells: readonly Cell[]) => Cell[]): void {
  if (!stamp) return
  stamp.cells = change(stamp.cells)
  redraw()
}

function listPatterns(): void {
  for (const { id, name, note, cells } of PATTERNS) {
    const { rows, cols } = sizeOf(cells)
    const side = Math.max(rows, cols, 5)
    const path = cells.map(([row, col]) => `M${col + (side - cols) / 2} ${row + (side - rows) / 2}h.9v.9h-.9z`).join('')
    const button = document.createElement('button')
    button.type = 'button'
    button.title = note
    button.dataset.pattern = id
    button.innerHTML = `<svg viewBox="0 0 ${side} ${side}" aria-hidden="true"><path d="${path}"/></svg>`
    // A soft hyphen, so the longest name can wrap
    button.append(name.replace('Pentadeca', 'Pentadeca\u00ad'))
    button.addEventListener('click', () => {
      openPanel(false)
      hold({ id, name, cells })
      announce(`${name}. ${note}. Choose a place on the board.`)
    })
    get('patterns').append(button)
  }
}

listenToPointers(board, {
  start(_x, _y, erase) {
    cursor = null
    hideToast()
    openPanel(false)
    if (erase) {
      paintAlive = false
      stroke = []
      return 'paint'
    }
    if (stamp) return 'place'
    if (tool === 'move') return 'pan'
    paintAlive = tool === 'draw'
    stroke = []
    return 'paint'
  },
  paint(fromX, fromY, x, y) {
    for (const [row, col] of lineBetween(cellAt(camera, size, fromX, fromY), cellAt(camera, size, x, y))) setCell(row, col, paintAlive)
    if (paintAlive) guide.did('draw')
    changed()
  },
  undoStroke() {
    for (const { row, col, was } of stroke.reverse()) life.set(row, col, was)
    stroke = []
    changed()
  },
  place(x, y) {
    placeAt(cellAt(camera, size, x, y))
  },
  hover(x, y) {
    if (!stamp) return
    pointer = cellAt(camera, size, x, y)
    redraw()
  },
  leave() {
    pointer = null
    redraw()
  },
  pan(dx, dy) {
    look(pan(camera, dx, dy))
  },
  zoom(x, y, factor) {
    look(zoomAt(camera, size, x, y, factor))
  },
})

// ---------- Keyboard ----------

const ARROWS: Record<string, Cell> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }

board.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const arrow = ARROWS[event.key]
  if (arrow) {
    event.preventDefault()
    const from = cursor ?? cellAt(camera, size, size.width / 2, size.height / 2)
    const far = event.shiftKey ? 10 : 1
    // The first press only shows where you are
    const move = cursor ? far : 0
    const row = Math.min(life.rows - 1, Math.max(0, from[0] + arrow[0] * move))
    const col = Math.min(life.cols - 1, Math.max(0, from[1] + arrow[1] * move))
    cursor = [row, col]
    pointer = null
    const [top, left] = cellAt(camera, size, 0, 0)
    const [bottom, right] = cellAt(camera, size, size.width, size.height)
    if (row <= top || row >= bottom || col <= left || col >= right) look({ ...camera, row: row + 0.5, col: col + 0.5 })
    announce(`Row ${row + 1}, column ${col + 1}, ${life.isAlive(row, col) ? 'alive' : 'dead'}`)
    redraw()
  }
  if (event.key === 'Enter' && cursor) {
    event.preventDefault()
    hideToast()
    if (stamp) return placeAt(cursor)
    const alive = tool === 'erase' ? false : !life.isAlive(...cursor)
    life.set(...cursor, alive)
    if (alive) guide.did('draw')
    announce(alive ? 'Alive' : 'Dead')
    changed()
  }
})
board.addEventListener('blur', () => {
  cursor = null
  redraw()
})

const SHORTCUTS: { key: string; shown: string; does: string; run: () => void }[] = [
  { key: ' ', shown: 'Space', does: 'Play or pause', run: () => play(!playing) },
  { key: 'n', shown: 'N', does: 'Next generation', run: next },
  { key: 's', shown: 'S', does: 'Restart this run', run: restart },
  { key: 'r', shown: 'R', does: 'New random board', run: () => randomBoard(newSeed()) },
  { key: 'c', shown: 'C', does: 'Clear the board', run: clearBoard },
  { key: 'd', shown: 'D', does: 'Draw', run: () => choose('draw') },
  { key: 'e', shown: 'E', does: 'Erase', run: () => choose('erase') },
  { key: 'm', shown: 'M', does: 'Move', run: () => choose('move') },
  { key: 't', shown: 'T', does: 'Turn the pattern', run: () => changeStamp(turn) },
  { key: 'f', shown: 'F', does: 'Flip the pattern', run: () => changeStamp(flip) },
  { key: '+', shown: '+', does: 'Zoom in', run: () => zoom(1.4) },
  { key: '-', shown: '−', does: 'Zoom out', run: () => zoom(1 / 1.4) },
  { key: '0', shown: '0', does: 'Show the whole board', run: () => look(fit(size, life)) },
  { key: '?', shown: '?', does: 'Open this help', run: openHelp },
]

document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return
  const target = event.target as HTMLElement
  if (event.key === 'Escape') {
    if (panel.classList.contains('open')) {
      openPanel(false)
      get('menu').focus()
    } else if (stamp) choose(tool)
    return
  }
  if (target.matches('select, input:not([type="range"], [type="checkbox"])')) return
  // Space already activates the focused control
  if (event.key === ' ' && target.closest('button, input, a')) return
  if (!store.settings.shortcuts && target !== board) return
  const key = event.key === '=' ? '+' : event.key.toLowerCase()
  const shortcut = SHORTCUTS.find((s) => s.key === key)
  if (!shortcut || (event.repeat && !'n+-'.includes(key))) return
  event.preventDefault()
  shortcut.run()
})

// After a mouse click, Space should play and pause instead of pressing the same button again
document.addEventListener('click', (event) => {
  if (event.detail && (event.target as HTMLElement).closest('.dock button:not(#menu), #placing button, .patterns button')) {
    board.focus({ preventScroll: true })
  }
})

// ---------- Panel ----------

function openPanel(open: boolean): void {
  if (panel.classList.contains('open') === open) return
  panel.classList.toggle('open', open)
  get('menu').setAttribute('aria-expanded', String(open))
  if (open) panel.querySelector<HTMLElement>('section:not([hidden]) button')?.focus({ preventScroll: true })
}

function openHelp(): void {
  get<HTMLDialogElement>('help-dialog').showModal()
  const ramp = get<HTMLCanvasElement>('ramp').getContext('2d')!
  for (let x = 0; x < 256; x++) {
    ramp.fillStyle = palette().ages[Math.max(1, Math.round(256 ** (x / 256)))]
    ramp.fillRect(x, 0, 1, 1)
  }
}

function clearBoard(): void {
  replace('The board is empty.', () => life.clear())
}

async function share(): Promise<void> {
  const link = shareLink(life, location.href)
  if (!link) return toast('This board is too large for a link. Save it on this device, or share a smaller one.')
  try {
    await navigator.clipboard.writeText(link)
    toast('Link copied. Anyone who opens it sees this board.')
  } catch {
    get<HTMLInputElement>('link').value = link
    get<HTMLDialogElement>('link-dialog').showModal()
    get<HTMLInputElement>('link').select()
  }
}

function listSaved(): void {
  const list = get('saved')
  list.replaceChildren(...store.boards().map(({ name, board: text }) => {
    const item = document.createElement('li')
    const open = document.createElement('button')
    open.type = 'button'
    open.className = 'open'
    open.textContent = name
    open.addEventListener('click', () => {
      const saved = decodeBoard(text)
      if (!saved) return toast(`“${name}” is damaged and cannot be opened. You can delete it.`)
      openPanel(false)
      replace(`“${name}” is open.`, () => show(saved))
      lookAtCells()
    })
    const remove = document.createElement('button')
    remove.type = 'button'
    remove.textContent = 'Delete'
    remove.setAttribute('aria-label', `Delete ${name}`)
    remove.addEventListener('click', () => {
      store.remove(name)
      listSaved()
      saveName.focus({ preventScroll: true })
      toast(`“${name}” was deleted.`, { label: 'Undo', run: () => { store.add(name, text); listSaved() } })
    })
    item.append(open, remove)
    return item
  }))
}

const CALM_SPEED = 4
/** The speed before flickering rules lowered it, until the visitor chooses another. */
let speedBefore: number | null = null

function setRule(next: string): void {
  if (next !== life.rule) {
    life.rule = next
    if (flickers(next)) {
      if (store.settings.speed > CALM_SPEED) {
        speedBefore = store.settings.speed
        change({ speed: CALM_SPEED })
      }
    } else if (speedBefore) {
      change({ speed: speedBefore })
      speedBefore = null
    }
  }
  showRule()
}

/** What to add to a message if the speed was lowered. */
function slowed(before: number): string {
  return store.settings.speed < before ? ` These rules flicker, so the speed is now ${CALM_SPEED} per second.` : ''
}

function chooseRule(next: string): void {
  const { speed } = store.settings
  setRule(next)
  changed()
  announce(`Rules: ${nameOf(next)}`)
  if (slowed(speed)) toast(slowed(speed).trim())
}

function showRule(custom = !RULES.some((r) => r.rule === life.rule)): void {
  rule.value = custom ? 'custom' : life.rule
  get('custom-rule').hidden = !custom
  ruleText.value = life.rule
  const [stays, born] = explain(life.rule)
  const note = custom ? 'B is for born and S for survives, each followed by numbers of living neighbors.' : RULES.find((r) => r.rule === life.rule)!.note
  get('rule-note').textContent = `${note} ${stays} ${born}`
  get('rule-shown').textContent = nameOf(life.rule)
  get('rule-shown').hidden = life.rule === CONWAY
  get('help-rule').textContent = nameOf(life.rule)
  get('help-stays').textContent = stays
  get('help-born').textContent = born
  get('help-others').textContent = stays.includes('never') ? 'All other cells stay dead.' : 'All other cells die or stay dead.'
}

function setEdges(value: Settings['edges']): void {
  life.joined = value === 'joined'
  edges.value = value
  if (store.settings.edges !== value) store.set({ edges: value })
}

function showSettings(): void {
  const { settings } = store
  speed.value = String(settings.speed)
  const perSecond = settings.speed === 1 ? '1 generation per second' : `${settings.speed} generations per second`
  get('speed-text').textContent = `Speed: ${settings.speed} per second`
  speed.setAttribute('aria-valuetext', perSecond)
  start.value = settings.start
  density.value = String(settings.density)
  get('density-text').textContent = `${settings.density}%`
  get('density-field').hidden = settings.start !== 'cells'
  theme.value = settings.theme
  shortcuts.checked = settings.shortcuts
  if (settings.theme === 'auto') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = settings.theme
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = palette().meta
  redraw()
}

function change(settings: Partial<Settings>): void {
  store.set(settings)
  showSettings()
}

const onClick = (id: string, run: () => void) => get(id).addEventListener('click', run)
onClick('play', () => play(!playing))
onClick('next', next)
onClick('back', restart)
onClick('zoom-in', () => zoom(1.4))
onClick('zoom-out', () => zoom(1 / 1.4))
onClick('zoom-fit', () => look(fit(size, life)))
onClick('menu', () => openPanel(!panel.classList.contains('open')))
onClick('turn', () => changeStamp(turn))
onClick('flip', () => changeStamp(flip))
onClick('done', () => choose(tool))
onClick('random', () => { openPanel(false); randomBoard(newSeed()) })
onClick('repeat', () => {
  const number = seed.valueAsNumber
  if (!Number.isInteger(number) || number < 0 || number > MAX_SEED) {
    toast(`Write a whole number from 0 to ${numbers.format(MAX_SEED)}.`)
    seed.focus()
    return
  }
  openPanel(false)
  randomBoard(number)
})
onClick('clear', () => { openPanel(false); clearBoard() })
onClick('share', () => void share())
onClick('import', () => exchange.openImport())
onClick('export', () => {
  if (life.population) exchange.openExport(life.alive(), life.generation, life.rule)
  else toast('There is nothing to export. Draw something first.')
})
onClick('help', openHelp)
onClick('guide-again', () => { openPanel(false); guide.start(); panel.scrollTo({ top: 0 }) })
for (const button of document.querySelectorAll<HTMLElement>('.dock [data-tool]')) {
  button.addEventListener('click', () => choose(button.dataset.tool as Tool))
}
get('save').addEventListener('submit', (event) => {
  event.preventDefault()
  const name = saveName.value.trim() || `Generation ${numbers.format(life.generation)}`
  if (store.add(name, encodeBoard(life))) {
    saveName.value = ''
    listSaved()
    toast(`“${name}” is saved on this device.`)
  } else {
    toast('This board could not be saved: the browser’s storage is full or blocked. Delete a saved board, or copy a link instead.')
  }
})
speed.addEventListener('input', () => {
  speedBefore = null
  change({ speed: speed.valueAsNumber })
})
rule.addEventListener('change', () => {
  if (rule.value !== 'custom') return chooseRule(rule.value)
  showRule(true)
  ruleText.focus()
})
get('custom-rule').addEventListener('submit', (event) => {
  event.preventDefault()
  const read = readRule(ruleText.value)
  if ('problem' in read) {
    toast(read.problem === 'flashes'
      ? 'Births with 0 neighbors can flash the whole board, so this game does not play them.'
      : 'Write rules like B36/S23, with numbers from 0 to 8.')
    ruleText.focus()
    return
  }
  chooseRule(read.rule)
  if (get('custom-rule').hidden) rule.focus()
})
start.addEventListener('change', () => change({ start: start.value as Settings['start'] }))
density.addEventListener('input', () => change({ density: density.valueAsNumber }))
theme.addEventListener('change', () => change({ theme: theme.value as Settings['theme'] }))
shortcuts.addEventListener('change', () => change({ shortcuts: shortcuts.checked }))
edges.addEventListener('change', () => { setEdges(edges.value as Settings['edges']); changed() })
darkDevice.addEventListener('change', showSettings)
lessMotion.addEventListener('change', redraw)

for (const { shown, does } of SHORTCUTS) {
  const row = document.createElement('div')
  row.innerHTML = '<dt><kbd></kbd></dt><dd></dd>'
  row.querySelector('kbd')!.textContent = shown
  row.querySelector('dd')!.textContent = does
  get('keys').append(row)
}

for (const { rule: value } of RULES) rule.add(new Option(nameOf(value), value))
rule.add(new Option('Custom', 'custom'))

const exchange = new Exchange({
  rule: () => life.rule,
  place(pattern) {
    openPanel(false)
    hold(pattern)
    announce(`${pattern.name}. Choose a place on the board.`)
    board.focus({ preventScroll: true })
  },
  open({ name, rule, cells }) {
    openPanel(false)
    replace(`“${name}” is open. Press Play.`, () => {
      // Text that names no rules is for Conway's
      setRule(rule ?? CONWAY)
      life.load(centered(cells, life.rows / 2, life.cols / 2))
    })
    lookAtCells()
    board.focus({ preventScroll: true })
  },
})

// ---------- Start ----------

const guide = new Guide({
  showLine() {
    replaceQuietly([[159, 255], [159, 256], [159, 257]])
    look({ row: 159.5, col: 256.5, scale: 36 })
  },
  clearBoard() {
    replaceQuietly([])
    choose('draw')
    look({ row: 160, col: 256, scale: 20 })
  },
  finish() {
    store.set({ guideSeen: true })
  },
}, announce)

/** Shows cells under Conway's rules, which the introduction teaches. */
function replaceQuietly(cells: Cell[]): void {
  play(false)
  setRule(CONWAY)
  life.load(cells)
  changed()
}

function openLink(): boolean {
  if (!isBoardLink(location.hash)) return false
  const shared = boardFromLink(location.hash)
  history.replaceState(null, '', location.pathname + location.search)
  if (!shared) {
    toast('This link is damaged or incomplete. Ask for it again.')
    return false
  }
  play(false)
  // Opening a link must not lose the board the visitor was working on
  keepBoard()
  const mine = store.last()
  if (mine && decodeBoard(mine)?.cells.length) keepCopy(mine)
  const { speed } = store.settings
  show(shared)
  lookAtCells()
  listSaved()
  toast(`Shared board opened. Press Play.${slowed(speed)}`)
  return true
}

function keepCopy(text: string): void {
  const saved = store.boards()
  if (saved.some((b) => b.board === text)) return
  const base = 'Before opening a link'
  let name = base
  for (let i = 2; saved.some((b) => b.name === name); i++) name = `${base} (${i})`
  store.add(name, text)
}

function openFirstBoard(): void {
  seed.value = String(newSeed())
  if (openLink()) return
  const last = store.last()
  const saved = last && decodeBoard(last)
  if (saved && saved.cells.length) {
    // The visitor already chose the speed for these rules
    life.rule = saved.rule
    show(saved)
    lookAtCells()
  } else {
    replaceQuietly(centered(PATTERNS.find((p) => p.id === 'glider-gun')!.cells, 150, 250))
    lookAtCells()
    look({ ...camera, row: camera.row + 6 })
    if (!lessMotion.matches) play(true)
  }
  if (!store.settings.guideSeen) guide.start()
}

get<HTMLButtonElement>('back').disabled = true
if (lessMotion.matches && !store.settings.guideSeen) store.settings.speed = 2
listPatterns()
listSaved()
setEdges(store.settings.edges)
showSettings()
showRule()
showTool()

new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect
  if (!width || !height) return
  size = { width, height }
  renderer.resize(size)
  if (opened) look(camera)
  else {
    openFirstBoard()
    opened = true
  }
  // Resizing empties the canvas, so it is drawn again at once to avoid a flash
  draw()
}).observe(board)

window.addEventListener('hashchange', () => {
  // Before that, openFirstBoard will read the link itself
  if (opened) openLink()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) keepBoard()
})
window.addEventListener('pagehide', keepBoard)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js')
}
