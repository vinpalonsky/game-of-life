import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { boardBox, drawLine, openEmpty, population } from './helpers'

const GUN = `#N Gosper glider gun
#C A comment
x = 36, y = 9, rule = B3/S23
24bo11b$22bobo11b$12b2o6b2o12b2o$11bo3bo4b2o12b2o$2o8bo5bo3b2o14b$2o8b
o3bob2o4bobo11b$10bo5bo7bo11b$11bo3bo20b$12b2o!`

const openImport = async (page: Page) => {
  await page.getByRole('button', { name: 'Import a pattern' }).click()
  await expect(page.getByLabel('Pattern', { exact: true })).toBeFocused()
}

test('a pasted pattern can be turned and placed', async ({ page }) => {
  await openEmpty(page)
  await openImport(page)
  await page.getByLabel('Pattern', { exact: true }).fill(GUN)
  await expect(page.locator('#import-result')).toHaveText('Gosper glider gun: 36 × 9, 36 living cells.')
  await page.getByRole('button', { name: 'Place it on this board' }).click()
  await expect(page.locator('#hint')).toContainText('Gosper glider gun')
  await page.keyboard.press('t')
  const { x, y, width, height } = await boardBox(page)
  await page.mouse.click(x + width / 2, y + height / 2)
  await expect(population(page)).toHaveText('36')
})

test('a file opens as a new board, and Undo returns the old one', async ({ page }) => {
  await openEmpty(page)
  await drawLine(page)
  await openImport(page)
  await page.getByLabel('Or choose a file').setInputFiles({ name: 'my gun.rle', mimeType: '', buffer: Buffer.from(GUN.replace(/^#.*\n/gm, '')) })
  await expect(page.locator('#import-result')).toHaveText('my gun: 36 × 9, 36 living cells.')
  await page.getByRole('button', { name: 'Open it as a new board' }).click()
  await expect(population(page)).toHaveText('36')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(population(page)).toHaveText('3')
})

test('problems are explained and the board stays the same', async ({ page }) => {
  await openEmpty(page)
  await drawLine(page)
  await openImport(page)
  const text = page.getByLabel('Pattern', { exact: true })
  const place = page.getByRole('button', { name: 'Place it on this board' })
  await place.click()
  await expect(page.locator('#import-result')).toContainText('Paste a pattern')
  for (const [bad, reason] of [
    ['<img src=x onerror=alert(1)>', 'not a pattern in RLE'],
    ['bo$2bo$3o', 'end is missing'],
    ['x = 1, y = 1, rule = WireWorld\no!', 'a kind of rules this game cannot play'],
    ['x = 1, y = 1, rule = B0/S\no!', 'can flash the whole board'],
    ['600o!', 'larger than the board'],
    ['3b!', 'no living cells'],
  ]) {
    await text.fill(bad)
    await expect(page.locator('#import-result')).toContainText(reason)
    await place.click()
    await expect(page.getByRole('dialog')).toBeVisible()
  }
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(population(page)).toHaveText('3')
})

test('the exported text and file open again as the same pattern', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await openEmpty(page)
  await drawLine(page)
  await page.getByRole('button', { name: 'Export this board' }).click()
  await page.getByRole('button', { name: 'Copy the text' }).click()
  await expect(page.locator('#export-result')).toHaveText('Copied.')
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toBe('x = 3, y = 1, rule = B3/S23\n3o!\n')

  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download a file' }).click()
  const file = await downloading
  expect(file.suggestedFilename()).toBe('game-of-life-generation-0.rle')
  expect(await readFile(await file.path(), 'utf8')).toBe(copied)
})

test('without permission to copy, the text is selected', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }))
  await openEmpty(page)
  await drawLine(page)
  await page.getByRole('button', { name: 'Export this board' }).click()
  await page.getByRole('button', { name: 'Copy the text' }).click()
  await expect(page.locator('#export-result')).toContainText('Copy the selected text')
  expect(await page.evaluate(() => { const t = document.activeElement as HTMLTextAreaElement; return t.value.slice(t.selectionStart, t.selectionEnd) })).toContain('3o!')
})

test('an empty board has nothing to export', async ({ page }) => {
  await openEmpty(page)
  await page.getByRole('button', { name: 'Export this board' }).click()
  await expect(page.getByText('There is nothing to export')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('the game says so when part of a pattern falls outside the board', async ({ page }) => {
  await openEmpty(page)
  await openImport(page)
  await page.getByLabel('Pattern', { exact: true }).fill('500o!')
  await page.getByRole('button', { name: 'Place it on this board' }).click()
  await page.keyboard.press('0')
  const { x, y, height } = await boardBox(page)
  await page.mouse.click(x + 60, y + height / 2)
  await expect(page.getByText('Part of it did not fit')).toBeVisible()
})
