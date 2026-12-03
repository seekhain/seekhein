import { test, expect } from '@playwright/test'
test('toast preview displays every tone and clears previews', async ({ page }) => {
  await page.goto('/toast-preview')
  for (const [tone, label] of [['success', 'Show course created'], ['warning', 'Show activity sync needs attention'], ['error', 'Show something went wrong'], ['info', 'Show information']]) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.locator(`[data-tone=${tone}]`).filter({ has: page.getByRole('button', { name: 'Dismiss notification' }) })).toBeVisible()
    await page.getByRole('button', { name: 'Dismiss all previews' }).click()
    await expect(page.getByRole('button', { name: 'Dismiss notification' })).toHaveCount(0)
  }
})

test('dedupe, actions, persistence, pause and Escape work', async ({ page }) => {
  await page.goto('/toast-preview')
  await page.getByRole('button', { name: 'Duplicate toast', exact: true }).click()
  const success = page.locator('.notification[data-tone=success]')
  await expect(success).toHaveCount(1)
  await expect(success).toContainText('×2')
  await success.hover()
  const progress = success.locator('.notification-progress')
  const before = await progress.getAttribute('style')
  await page.waitForTimeout(350)
  expect(await progress.getAttribute('style')).toBe(before)
  await success.getByRole('button', { name: 'Dismiss notification' }).focus()
  await page.mouse.move(700, 600)
  await page.waitForTimeout(350)
  expect(await progress.getAttribute('style')).toBe(before)
  await page.keyboard.press('Escape')
  await expect(success).toHaveCount(0)
  await page.getByRole('button', { name: 'Toast with action', exact: true }).click()
  await page.getByRole('button', { name: 'Try action', exact: true }).click()
  await expect(page.getByText('Preview actions completed: 1')).toBeVisible()
  await page.getByRole('button', { name: 'Dismiss all previews' }).click()
  await page.getByRole('button', { name: 'Persistent error', exact: true }).click()
  await expect(page.locator('.notification[data-tone=error]')).toHaveAttribute('role', 'alert')
  await expect(page.locator('.notification[data-tone=error] .notification-progress')).toHaveCount(0)
  await page.mouse.move(700, 600)
  await page.waitForTimeout(6200)
  await expect(page.locator('.notification[data-tone=error]')).toBeVisible()
})

test('timed notifications resume after visibility pauses and expire', async ({ page }) => {
  await page.goto('/toast-preview')
  await page.getByRole('button', { name: 'Show information', exact: true }).click()
  await page.mouse.move(700, 600)
  const toast = page.locator('.notification[data-tone=info]')
  const bar = toast.locator('.notification-progress')
  await page.waitForTimeout(200)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')) })
  const paused = await bar.getAttribute('style')
  await page.waitForTimeout(300)
  expect(await bar.getAttribute('style')).toBe(paused)
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: false }); document.dispatchEvent(new Event('visibilitychange')) })
  await expect(toast).toHaveCount(0, { timeout: 8000 })
})

test('long notifications stay bounded and all dark palettes expose type accents', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/toast-preview')
  await page.getByRole('button', { name: 'Long message', exact: true }).click()
  expect((await page.locator('.notification').boundingBox())!.height).toBeLessThanOrEqual(240)
  await page.getByRole('button', { name: 'Dismiss all previews' }).click()
  for (const theme of ['teal', 'indigo', 'emerald', 'coral', 'gold', 'ember', 'lime', 'violet', 'paper', 'ocean']) {
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme; document.documentElement.classList.add('dark') }, theme)
    for (const label of ['Show course created', 'Show activity sync needs attention', 'Show something went wrong', 'Show information']) {
      await page.getByRole('button', { name: label, exact: true }).click()
      const toast = page.locator('.notification:not([data-ending-style])')
      const colors = await toast.evaluate(el => ({ edge: getComputedStyle(el).borderLeftColor, border: getComputedStyle(el).borderTopColor, tile: getComputedStyle(el.querySelector('.notification-icon')!).backgroundColor, background: getComputedStyle(el).backgroundColor }))
      expect(colors.edge).not.toBe(colors.border)
      expect(colors.tile).not.toBe(colors.background)
      await page.getByRole('button', { name: 'Dismiss all previews' }).click()
      await expect(page.locator('.notification')).toHaveCount(0)
    }
  }
})
