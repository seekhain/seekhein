import { test, expect } from '@playwright/test'
test('theme preview switches palettes and modes and persists', async ({ page }) => {
  await page.goto('/loader-preview')
  for (const [id, label] of [['teal', 'Teal Spark'], ['indigo', 'Indigo Pulse'], ['emerald', 'Emerald Terminal'], ['coral', 'Coral Campus'], ['gold', 'Midnight Gold'], ['ember', 'Navy Ember'], ['lime', 'Navy Lime'], ['violet', 'Violet Pulse'], ['paper', 'Paper & Ink'], ['ocean', 'Ocean Mint']]) {
    await page.getByRole('button', { name: 'Theme preview' }).click()
    await page.getByRole('menuitem', { name: new RegExp(label) }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', id)
    for (const mode of ['Light', 'Dark']) {
      await page.getByRole('button', { name: 'Theme preview' }).click()
      await page.getByRole('menuitem', { name: new RegExp(mode) }).click()
      await expect(page.locator('html')).toHaveAttribute('data-mode', mode.toLowerCase())
    }
  }
  await page.keyboard.press('Alt+t')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'teal')
  await page.keyboard.press('Alt+m')
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await page.keyboard.press('Alt+m')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'teal')
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('button', { name: 'Theme preview' }).click()
  await page.getByRole('menuitem', { name: 'System', exact: true }).click()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).not.toHaveClass(/dark/)
})

test('gallery scopes all twenty theme previews independently', async ({ page }) => {
  await page.goto('/theme-gallery')
  await expect(page.locator('main section[data-theme]')).toHaveCount(20)
  const colors = await page.locator('section[data-theme=gold]').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).backgroundColor))
  expect(colors[0]).not.toBe(colors[1])
})
