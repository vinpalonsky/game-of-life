import { expect, test } from 'vitest'
import { stepsDue } from '../../src/clock'

test('time adds up across frames', () => {
  let left = 0
  let total = 0
  for (let frame = 0; frame < 60; frame++) {
    const due = stepsDue(left, 1000 / 60, 8)
    left = due.left
    total += due.steps
  }
  expect(total).toBeGreaterThanOrEqual(7)
  expect(total).toBeLessThanOrEqual(8)
})

test('returning to a hidden tab does not cause a jump', () => {
  expect(stepsDue(0, 60 * 60 * 1000, 8).steps).toBeLessThanOrEqual(2)
  expect(stepsDue(0, 60 * 60 * 1000, 60).steps).toBeLessThanOrEqual(15)
})
