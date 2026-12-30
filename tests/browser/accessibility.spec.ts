import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { openEmpty } from './helpers'

for (const theme of ['light', 'dark'] as const) {
  test(`no known accessibility problems in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme })
    await page.goto('./')
    const problems = async () => (await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)
    expect(await problems()).toEqual([])
    await page.getByRole('button', { name: 'Skip', exact: true }).click()
    await page.getByRole('button', { name: 'Glider', exact: true }).click()
    await page.getByRole('button', { name: 'Clear the board' }).click()
    await expect(page.getByText('The board is empty.')).toBeVisible()
    await page.waitForTimeout(300)
    expect(await problems()).toEqual([])
    await page.getByLabel('Rules of this board').selectOption({ label: 'Day & Night, B3678/S34678' })
    await page.getByLabel('Rules of this board').selectOption({ label: 'Custom' })
    expect(await problems()).toEqual([])
    await page.locator('#board').focus()
    await page.keyboard.press('?')
    expect(await problems()).toEqual([])
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Import a pattern' }).click()
    await page.locator('#import-text').fill('oops')
    expect(await problems()).toEqual([])
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Block' }).click()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await page.getByRole('button', { name: 'Export this board' }).click()
    expect(await problems()).toEqual([])
  })
}

test('the keyboard reaches every control and says what happens on the board', async ({ page }) => {
  await openEmpty(page)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(page.locator('#announcer')).toHaveText('Alive')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#announcer')).toHaveText(/^Row \d+, column \d+, dead$/)

  const reached = new Set<string>()
  for (let i = 0; i < 70; i++) {
    await page.keyboard.press('Tab')
    reached.add(await page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim() || ''))
  }
  for (const id of ['play', 'next', 'speed', 'zoom-fit', 'start', 'seed', 'rule', 'share', 'save-name', 'import', 'export', 'edges', 'theme', 'shortcuts', 'help']) {
    expect(reached, id).toContain(id)
  }
})
