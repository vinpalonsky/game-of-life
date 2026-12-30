import { expect, test } from '@playwright/test'
import { drawLine, openEmpty, population } from './helpers'

const LAST = 'game-of-life:last'
const BLOCK = '#board=1-j-0-10-10-2on2o'
const CELL = '#board=1-j-0-10-10-o'

test('closing a tab that was never shown keeps the last board', async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, '"1-j-0-5-5-3o"')
    // Browsers do not measure pages in background tabs
    window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
  }, LAST)
  await page.goto('./')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  expect(await page.evaluate((key) => localStorage.getItem(key), LAST)).toBe('"1-j-0-5-5-3o"')
})

test('opening several links never loses the visitor’s own board', async ({ page }) => {
  await openEmpty(page)
  await drawLine(page)
  // At once, before the automatic save
  await page.evaluate((hash) => { location.hash = hash }, BLOCK)
  await expect(population(page)).toHaveText('4')
  await page.evaluate((hash) => { location.hash = hash }, CELL)
  await expect(population(page)).toHaveText('1')
  await page.getByRole('button', { name: 'Before opening a link', exact: true }).click()
  await expect(population(page)).toHaveText('3')
})

test('all controls fit in one row on a laptop', async ({ page }) => {
  await openEmpty(page)
  expect((await page.locator('.dock').boundingBox())!.height).toBeLessThan(80)
})
