/**
 * Rules are written as "B3/S23": the numbers of living neighbors that bring a dead cell to life (born),
 * and those that keep a living cell alive (survives).
 */
export const CONWAY = 'B3/S23'

export const RULES: readonly { rule: string; name: string; note: string }[] = [
  { rule: CONWAY, name: 'Conway', note: 'The original Game of Life.' },
  { rule: 'B36/S23', name: 'HighLife', note: 'Like Conway’s, but with a pattern that copies itself.' },
  { rule: 'B3678/S34678', name: 'Day & Night', note: 'Living and dead cells behave in the same way. Try a crowded random board.' },
  { rule: 'B2/S', name: 'Seeds', note: 'Every cell dies at once, yet almost any drawing explodes.' },
  { rule: 'B3/S012345678', name: 'Life without Death', note: 'Cells never die, so patterns only grow.' },
  { rule: 'B3/S12345', name: 'Maze', note: 'Grows into winding corridors.' },
]

const ALSO_CALLED: Record<string, string> = { life: CONWAY, highlife: 'B36/S23', seeds: 'B2/S' }

const digits = (text: string) => [...new Set(text)].sort().join('')

/** Reads the ways other programs write rules, such as "b36s23", "S23/B36" and "23/36". */
export function readRule(text: string): { rule: string } | { problem: 'unknown' | 'flashes' } {
  // What follows ":" is only the shape of the board
  const clean = text.split(':')[0].trim().toLowerCase()
  if (Object.hasOwn(ALSO_CALLED, clean)) return { rule: ALSO_CALLED[clean] }
  const bornFirst = /^b([0-8]*)\/?s([0-8]*)$/.exec(clean)
  const staysFirst = /^s([0-8]*)\/?b([0-8]*)$/.exec(clean) ?? /^([0-8]*)\/([0-8]*)$/.exec(clean)
  if ((!bornFirst && !staysFirst) || clean === '/') return { problem: 'unknown' }
  const [born, stays] = bornFirst ? [bornFirst[1], bornFirst[2]] : [staysFirst![2], staysFirst![1]]
  // Empty space would come alive all at once, and the whole board could flash
  if (born.includes('0')) return { problem: 'flashes' }
  return { rule: `B${digits(born)}/S${digits(stays)}` }
}

export function partsOf(rule: string): { born: string; stays: string } {
  const [born, stays] = rule.slice(1).split('/S')
  return { born, stays }
}

export function nameOf(rule: string): string {
  const known = RULES.find((r) => r.rule === rule)
  return known ? `${known.name}, ${rule}` : rule
}

/** With births at 1 or 2 neighbors, a large part of the board changes every generation. */
export const flickers = (rule: string) => /[12]/.test(partsOf(rule).born)

const list = (numbers: string) => [...numbers].join(', ').replace(/, (\d)$/, ' or $1')

/** What happens to living cells, and to dead ones. */
export function explain(rule: string): [string, string] {
  const { born, stays } = partsOf(rule)
  return [
    stays === '012345678' ? 'A living cell never dies.'
      : stays ? `A living cell stays alive with ${list(stays)} living ${stays === '1' ? 'neighbor' : 'neighbors'}.`
        : 'A living cell always dies.',
    born ? `A dead cell comes alive with ${born.length === 1 ? 'exactly ' : ''}${list(born)}.` : 'No dead cell ever comes alive.',
  ]
}

/** One entry per case: dead cells with 0 to 8 neighbors, then living cells with 0 to 8. */
export function outcomes(rule: string): Uint8Array {
  const { born, stays } = partsOf(rule)
  const table = new Uint8Array(18)
  for (const n of born) table[Number(n)] = 1
  for (const n of stays) table[9 + Number(n)] = 1
  return table
}
