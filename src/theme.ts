import { TRAIL } from './life'

type Rgb = readonly [number, number, number]
interface Stops { field: Rgb; outside: Rgb; line: Rgb; ages: readonly (readonly [age: number, color: Rgb])[]; trail: Rgb; mark: string; meta: string }

const LIGHT: Stops = {
  field: [250, 246, 251],
  outside: [225, 211, 230],
  line: [236, 226, 240],
  // Eosin pink to hematoxylin violet
  ages: [[1, [233, 64, 122]], [6, [186, 45, 140]], [40, [107, 42, 143]], [255, [48, 26, 92]]],
  trail: [240, 170, 196],
  mark: '#2a1838',
  meta: '#efe6f1',
}
const DARK: Stops = {
  field: [10, 18, 48],
  outside: [27, 39, 82],
  line: [18, 28, 66],
  // Fluorescent dyes: amber, green, blue
  ages: [[1, [255, 203, 92]], [6, [150, 222, 140]], [40, [60, 200, 180]], [255, [84, 134, 255]]],
  trail: [96, 78, 88],
  mark: '#ffffff',
  meta: '#141e42',
}

export interface Palette {
  /** One color per age. Index 0 is an empty cell. */
  ages: string[]
  agePixels: Uint32Array
  trails: string[]
  trailPixels: Uint32Array
  outside: string
  line: string
  mark: string
  meta: string
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const css = (color: Rgb) => `rgb(${color.map(Math.round).join(' ')})`

function pixels(colors: Rgb[]): Uint32Array {
  const bytes = new Uint8ClampedArray(colors.length * 4)
  colors.forEach((color, i) => bytes.set([...color.map(Math.round), 255], i * 4))
  return new Uint32Array(bytes.buffer)
}

function build(stops: Stops): Palette {
  const ages: Rgb[] = [stops.field]
  for (let age = 1; age < 256; age++) {
    const next = Math.max(1, stops.ages.findIndex(([end]) => age <= end))
    const [from, a] = stops.ages[next - 1]
    const [to, b] = stops.ages[next]
    // Equal steps for each doubling of the age, because most changes happen early
    ages.push(mix(a, b, Math.log(age / from) / Math.log(to / from)))
  }
  const trails: Rgb[] = []
  for (let left = 0; left <= TRAIL; left++) trails.push(mix(stops.field, stops.trail, left / TRAIL))
  return {
    ages: ages.map(css),
    agePixels: pixels(ages),
    trails: trails.map(css),
    trailPixels: pixels(trails),
    outside: css(stops.outside),
    line: css(stops.line),
    mark: stops.mark,
    meta: stops.meta,
  }
}

export const PALETTES = { light: build(LIGHT), dark: build(DARK) }
