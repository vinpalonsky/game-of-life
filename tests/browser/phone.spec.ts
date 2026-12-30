import { expect, test, type CDPSession, type Page } from '@playwright/test'
import { boardBox, openEmpty, population } from './helpers'

type Point = { x: number; y: number }
const touch = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: Point[]) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) })
const connect = (page: Page) => page.context().newCDPSession(page)

test('a finger draws', async ({ page }) => {
  await openEmpty(page)
  const { x, y } = await boardBox(page)
  const cdp = await connect(page)
  await touch(cdp, 'touchStart', { x: x + 60, y: y + 100 })
  await touch(cdp, 'touchMove', { x: x + 260, y: y + 100 })
  await touch(cdp, 'touchEnd')
  await expect.poll(async () => Number(await population(page).textContent())).toBeGreaterThan(10)
})

test('two fingers zoom without leaving marks', async ({ page }) => {
  await openEmpty(page)
  const { x, y } = await boardBox(page)
  const cdp = await connect(page)
  const scale = page.locator('#scale-bar')
  const before = await scale.getAttribute('style')
  const [a, b] = [{ x: x + 150, y: y + 150 }, { x: x + 200, y: y + 150 }]
  await touch(cdp, 'touchStart', a)
  await touch(cdp, 'touchMove', { x: a.x + 12, y: a.y })
  await touch(cdp, 'touchStart', { x: a.x + 12, y: a.y }, b)
  await touch(cdp, 'touchMove', { x: a.x - 60, y: a.y }, { x: b.x + 60, y: b.y })
  await expect(scale).not.toHaveAttribute('style', before!)
  await touch(cdp, 'touchEnd')
  await expect(population(page)).toHaveText('0')
})

test('the menu opens as a sheet, and choosing a pattern closes it', async ({ page }) => {
  await openEmpty(page)
  await expect(page.locator('#panel')).toBeHidden()
  await page.getByRole('button', { name: 'Menu' }).tap()
  await page.getByRole('button', { name: 'Pulsar' }).tap()
  await expect(page.locator('#panel')).toBeHidden()
  expect((await page.locator('.strip').boundingBox())!.height).toBeLessThan(70)
  const { x, y, width, height } = await boardBox(page)
  await page.touchscreen.tap(x + width / 2, y + height / 2)
  await expect(population(page)).toHaveText('48')
})

test('nothing is cut off at common sizes, also after rotating', async ({ page }) => {
  await openEmpty(page)
  for (const size of [{ width: 360, height: 640 }, { width: 412, height: 839 }, { width: 839, height: 412 }, { width: 768, height: 1024 }]) {
    await page.setViewportSize(size)
    for (const id of ['play', 'next', 'back', 'speed', 'zoom-in', 'zoom-fit', 'menu']) {
      const box = (await page.locator(`#${id}`).boundingBox())!
      expect(box.x, `${id} at ${size.width}`).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, `${id} at ${size.width}`).toBeLessThanOrEqual(size.width)
      expect(box.y + box.height, `${id} at ${size.width}`).toBeLessThanOrEqual(size.height)
    }
    expect((await boardBox(page)).height, `board at ${size.width}`).toBeGreaterThan(180)
  }
})

test('the import window fits a phone and leads to placing', async ({ page }) => {
  await openEmpty(page)
  await page.getByRole('button', { name: 'Menu' }).tap()
  await page.getByRole('button', { name: 'Import a pattern' }).tap()
  await page.locator('#import-text').fill('#N Glider\nbo$2bo$3o!')
  const dialog = (await page.locator('#import-dialog').boundingBox())!
  expect(dialog.x).toBeGreaterThanOrEqual(0)
  expect(dialog.x + dialog.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  await page.getByRole('button', { name: 'Place it on this board' }).tap()
  await expect(page.locator('#panel')).toBeHidden()
  const { x, y, width, height } = await boardBox(page)
  await page.touchscreen.tap(x + width / 2, y + height / 2)
  await expect(population(page)).toHaveText('5')
})

test('the rules can be changed on a phone and stay in view', async ({ page }) => {
  await openEmpty(page)
  await page.getByRole('button', { name: 'Menu' }).tap()
  await page.getByLabel('Rules of this board').selectOption({ label: 'Life without Death, B3/S012345678' })
  const { width } = page.viewportSize()!
  const shown = (await page.locator('#rule-shown').boundingBox())!
  expect(shown.x).toBeGreaterThanOrEqual(0)
  expect(shown.x + shown.width).toBeLessThanOrEqual(width)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
})
