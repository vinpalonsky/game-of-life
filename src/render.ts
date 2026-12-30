import { cellAt, type Camera, type Size } from './camera'
import { TRAIL, type Cell, type Life } from './life'
import type { Palette } from './theme'

/** From this size, cells are drawn as rounded shapes instead of plain pixels. */
const SHAPES_FROM = 6
const LINES_FROM = 11

export interface Scene {
  life: Life
  camera: Camera
  size: Size
  palette: Palette
  trails: boolean
  /** Preview of the pattern that will be placed. */
  ghost: readonly Cell[]
  /** The cell chosen with the keyboard. */
  cursor: Cell | null
}

export class Renderer {
  private context: CanvasRenderingContext2D
  private map = document.createElement('canvas')
  private mapContext = this.map.getContext('2d')!
  private image: ImageData | null = null

  constructor(canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d', { alpha: false })!
  }

  resize(size: Size): void {
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const { canvas } = this.context
    canvas.width = Math.round(size.width * ratio)
    canvas.height = Math.round(size.height * ratio)
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  draw(scene: Scene): void {
    const { context } = this
    const { life, camera, size, palette, ghost, cursor } = scene
    const { scale } = camera
    const x = (col: number) => size.width / 2 + (col - camera.col) * scale
    const y = (row: number) => size.height / 2 + (row - camera.row) * scale

    context.fillStyle = palette.outside
    context.fillRect(0, 0, size.width, size.height)

    if (scale < SHAPES_FROM) this.drawMap(scene, x(0), y(0))
    else this.drawShapes(scene, x, y)

    if (ghost.length) {
      context.globalAlpha = 0.6
      context.fillStyle = palette.mark
      for (const [row, col] of ghost) if (life.contains(row, col)) context.fillRect(x(col), y(row), scale, scale)
      context.globalAlpha = 1
    }
    if (cursor) {
      const side = Math.max(scale, 9)
      const [row, col] = cursor
      context.strokeStyle = palette.mark
      context.lineWidth = 2
      context.strokeRect(x(col + 0.5) - side / 2 - 2, y(row + 0.5) - side / 2 - 2, side + 4, side + 4)
    }
  }

  /** Far away: one pixel per cell, enlarged. */
  private drawMap({ life, camera, palette, trails }: Scene, left: number, top: number): void {
    if (!this.image || this.map.width !== life.cols || this.map.height !== life.rows) {
      this.map.width = life.cols
      this.map.height = life.rows
      this.image = this.mapContext.createImageData(life.cols, life.rows)
    }
    const pixels = new Uint32Array(this.image.data.buffer)
    const { age, trail } = life
    const { agePixels, trailPixels } = palette
    for (let i = 0; i < pixels.length; i++) {
      pixels[i] = age[i] ? agePixels[age[i]] : trailPixels[trails ? trail[i] : 0]
    }
    this.mapContext.putImageData(this.image, 0, 0)
    this.context.imageSmoothingEnabled = camera.scale < 1
    this.context.drawImage(this.map, left, top, life.cols * camera.scale, life.rows * camera.scale)
  }

  /** Close up: rounded cells, and shrinking dots where cells died. */
  private drawShapes({ life, camera, size, palette, trails }: Scene, x: (col: number) => number, y: (row: number) => number): void {
    const { context } = this
    const { scale } = camera
    const [firstRow, firstCol] = cellAt(camera, size, 0, 0).map((v) => Math.max(0, v))
    const [lastRow, lastCol] = cellAt(camera, size, size.width, size.height)
    const rows = Math.min(life.rows - 1, lastRow)
    const cols = Math.min(life.cols - 1, lastCol)

    context.fillStyle = palette.ages[0]
    context.fillRect(x(0), y(0), life.cols * scale, life.rows * scale)

    if (scale >= LINES_FROM) {
      context.fillStyle = palette.line
      for (let row = firstRow; row <= rows + 1; row++) context.fillRect(x(0), y(row) - 0.5, life.cols * scale, 1)
      for (let col = firstCol; col <= cols + 1; col++) context.fillRect(x(col) - 0.5, y(0), 1, life.rows * scale)
    }

    const gap = scale * 0.06
    const side = scale - gap * 2
    for (let row = firstRow; row <= rows; row++) {
      for (let col = firstCol; col <= cols; col++) {
        const i = row * life.cols + col
        const age = life.age[i]
        const left = trails ? life.trail[i] : 0
        if (!age && !left) continue
        context.beginPath()
        if (age) {
          context.fillStyle = palette.ages[age]
          context.roundRect(x(col) + gap, y(row) + gap, side, side, scale * 0.3)
        } else {
          context.fillStyle = palette.trails[left]
          context.arc(x(col + 0.5), y(row + 0.5), (side / 2) * (0.35 + (0.5 * left) / TRAIL), 0, Math.PI * 2)
        }
        context.fill()
      }
    }
  }
}
