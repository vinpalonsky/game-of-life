/** Longer pauses, such as a hidden tab, are not caught up. */
const LONGEST_FRAME = 200

/** How many generations to advance, and the unused part of the next one. */
export function stepsDue(left: number, elapsed: number, speed: number): { steps: number; left: number } {
  const due = left + (Math.min(elapsed, LONGEST_FRAME) / 1000) * speed
  const steps = Math.floor(due)
  return { steps, left: due - steps }
}
