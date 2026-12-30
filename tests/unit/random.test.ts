import { expect, test } from 'vitest'
import { Life } from '../../src/life'
import { fillRandom, scatterPatterns } from '../../src/random'

const board = (fill: (life: Life) => void) => {
  const life = new Life()
  fill(life)
  return life
}

test('the same number gives the same board, another gives a different one', () => {
  for (const fill of [(s: number) => board((l) => fillRandom(l, s, 0.3)), (s: number) => board((l) => scatterPatterns(l, s))]) {
    expect([...fill(42).alive()]).toEqual([...fill(42).alive()])
    expect([...fill(42).alive()]).not.toEqual([...fill(43).alive()])
  }
})

test.each([0.05, 0.3, 0.6])('density %f fills about that share of the board', (density) => {
  const life = board((l) => fillRandom(l, 1, density))
  expect(life.population / (512 * 320)).toBeCloseTo(density, 1)
})

test('starting again removes the previous board', () => {
  const life = board((l) => fillRandom(l, 1, 0.6))
  life.step()
  scatterPatterns(life, 5)
  expect(life.population).toBeLessThan(5000)
  expect(life.generation).toBe(0)
})
