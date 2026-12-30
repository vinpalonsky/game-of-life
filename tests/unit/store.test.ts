import { expect, test } from 'vitest'
import { DEFAULTS, Store } from '../../src/store'

class FakeStorage {
  data = new Map<string, string>()
  full = false
  getItem(key: string) { return this.data.get(key) ?? null }
  setItem(key: string, value: string) {
    if (this.full) throw new DOMException('full', 'QuotaExceededError')
    this.data.set(key, value)
  }
  removeItem(key: string) { this.data.delete(key) }
}

const BOARD = '1-j-0-3-3-3o'

test('remembers the last board, saved boards and settings', () => {
  const storage = new FakeStorage()
  const store = new Store(storage)
  store.saveLast(BOARD)
  store.add('My gun', BOARD)
  store.set({ speed: 20 })

  const later = new Store(storage)
  expect(later.last()).toBe(BOARD)
  expect(later.boards()).toEqual([{ name: 'My gun', board: BOARD }])
  expect(later.settings).toEqual({ ...DEFAULTS, speed: 20 })
})

test('saving under an existing name replaces that board', () => {
  const store = new Store(new FakeStorage())
  store.add('a', '1-j-0-0-0-o')
  store.add('a', BOARD)
  expect(store.boards()).toEqual([{ name: 'a', board: BOARD }])
})

test('removes one board', () => {
  const store = new Store(new FakeStorage())
  store.add('a', BOARD)
  store.add('b', BOARD)
  store.remove('a')
  expect(store.boards().map((b) => b.name)).toEqual(['b'])
})

test('full storage reports failure and keeps earlier boards', () => {
  const storage = new FakeStorage()
  const store = new Store(storage)
  store.add('a', BOARD)
  storage.full = true
  expect(store.add('b', BOARD)).toBe(false)
  expect(store.boards().map((b) => b.name)).toEqual(['a'])
})

test('works without storage, for example when the browser blocks it', () => {
  const store = new Store(null)
  expect(store.last()).toBeNull()
  expect(store.add('a', BOARD)).toBe(false)
  store.set({ speed: 30 })
  expect(store.settings.speed).toBe(30)
})

test('damaged or foreign data falls back to safe values', () => {
  const storage = new FakeStorage()
  storage.setItem('game-of-life:boards', '[{"name":5},{"name":"ok","board":"1-j-0-0-0-o"},null]')
  storage.setItem('game-of-life:settings', '{"speed":"fast","theme":"pink","edges":"walls","density":900}')
  const store = new Store(storage)
  expect(store.boards()).toEqual([{ name: 'ok', board: '1-j-0-0-0-o' }])
  expect(store.settings).toEqual({ ...DEFAULTS, edges: 'walls' })
  storage.setItem('game-of-life:boards', '{oops')
  expect(store.boards()).toEqual([])
})
