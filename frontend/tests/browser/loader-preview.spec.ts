import { test, expect } from '@playwright/test'

test('physics completes repeated cycles without collapsing at emergence or drifting with frame rate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/loader-preview')
  const result = await page.evaluate(async () => {
    const modulePath = '/src/pages/stair-physics.ts'
    const { createSim, buildLut } = await import(modulePath)
    const path = document.querySelector('[aria-label="Large animation preview"] svg > path') as SVGPathElement
    const lut = buildLut((d: number) => path.getPointAtLength(d), path.getTotalLength())
    const sim = createSim(lut), phases = new Set<string>()
    const p = { x: 0, y: 0, sx: 1, sy: 1, angle: 0, opacity: 0 }
    let balancedSamples = 0, maxRadiusDifference = 0
    let previous = '', cycles = 0, emergeSeed = 0, minimumEmergeRatio = 1, finite = true, peakWidth = 0
    for (let i = 0; i < 240 * 30; i++) {
      sim.advance(1 / 240); sim.pose(p)
      const phase = sim.phase()
      phases.add(phase)
      finite &&= Object.values(p).every(Number.isFinite) && p.sx > 0 && p.sy >= 0
      peakWidth = Math.max(peakWidth, p.sx)
      if (phase === 'emerge' && previous !== phase) { emergeSeed = p.sy; cycles++ }
      if (phase === 'emerge') {
        minimumEmergeRatio = Math.min(minimumEmergeRatio, p.sy / emergeSeed)
        const drops: Array<{ x: number; y: number; r: number }> = []
        for (let j = 0; j < 15; j++) {
          const d = { x: 0, y: 0, r: 0 }
          if (sim.droplet(j, d) && d.r > .2 && d.r < 1.5) drops.push(d)
        }
        if (drops.some(d => d.x < 19.9) && drops.some(d => d.x > 20.1)) {
          balancedSamples++
          maxRadiusDifference = Math.max(maxRadiusDifference, Math.max(...drops.map(d => d.r)) - Math.min(...drops.map(d => d.r)))
        }
      }
      previous = phase
    }
    const at = (fps: number) => {
      const s = createSim(lut)
      for (let i = 0; i < fps * 6; i++) s.advance(1 / fps)
      return s.pose({ ...p })
    }
    const low = at(30), high = at(144)
    return { balancedSamples, maxRadiusDifference, phases: [...phases], cycles, minimumEmergeRatio, finite, peakWidth, frameRateDelta: Math.hypot(low.x - high.x, low.y - high.y) }
  })
  expect(result.phases).toEqual(expect.arrayContaining(['ground', 'crouch', 'air', 'sink', 'flow', 'pool', 'emerge']))
  expect(result.cycles).toBeGreaterThanOrEqual(4)
  expect(result.minimumEmergeRatio).toBeGreaterThan(.85)
  expect(result.finite).toBe(true)
  expect(result.balancedSamples).toBeGreaterThan(20)
  expect(result.maxRadiusDifference).toBeLessThan(.001)
  expect(result.peakWidth).toBeLessThan(1.5)
  expect(result.frameRateDelta).toBeLessThan(1)
})

test('physics preview pauses, resumes, changes speed and keeps a crisp small-size fallback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/loader-preview')
  const square = page.locator('.stair-preview-square').first()
  await expect.poll(() => square.getAttribute('data-phase'), { timeout: 10000, intervals: [50] }).toBe('emerge')
  await page.getByRole('button', { name: 'Pause animation', exact: true }).click()
  const paused = await square.getAttribute('transform')
  await page.waitForTimeout(150)
  expect(await square.getAttribute('transform')).toBe(paused)
  await page.screenshot({ path: '/tmp/seekhein-physics-emerge.png', fullPage: true })
  await page.getByRole('slider', { name: 'Playback speed' }).fill('1.5')
  expect(await square.getAttribute('transform')).toBe(paused)
  await page.getByRole('button', { name: 'Play animation', exact: true }).click()
  await expect.poll(() => square.getAttribute('transform')).not.toBe(paused)
  expect(await page.locator('svg[width="24"] g[filter]').count()).toBe(0)
})

test('reduced motion starts at the bottom and explicit play works on mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/loader-preview')
  const square = page.locator('.stair-preview-square').first()
  await expect(square).toHaveAttribute('transform', 'translate(20 76.5) rotate(0) scale(1 1)')
  await page.waitForTimeout(150)
  await expect(square).toHaveAttribute('data-phase', 'ground')
  await page.getByRole('button', { name: 'Play animation', exact: true }).click()
  await expect.poll(() => square.getAttribute('data-phase')).not.toBe('ground')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
