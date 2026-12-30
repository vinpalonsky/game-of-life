import { expect, type Page } from '@playwright/test'

export const population = (page: Page) => page.locator('#population')
export const generation = (page: Page) => page.locator('#generation')

/** Opens the game with the introduction already seen and an empty, paused board. */
export async function openEmpty(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (location.protocol === 'about:') return
    if (!localStorage.getItem('game-of-life:settings')) localStorage.setItem('game-of-life:settings', '{"guideSeen":true}')
  })
  await page.goto('./')
  await page.locator('#board').focus()
  await page.keyboard.press('c')
  await expect(population(page)).toHaveText('0')
}

export async function boardBox(page: Page) {
  return (await page.locator('#board').boundingBox())!
}

/** Three cells in a row, drawn with the keyboard. */
export async function drawLine(page: Page): Promise<void> {
  await page.locator('#board').focus()
  for (const key of ['ArrowRight', 'Enter', 'ArrowRight', 'Enter', 'ArrowRight', 'Enter']) await page.keyboard.press(key)
  await expect(population(page)).toHaveText('3')
}
