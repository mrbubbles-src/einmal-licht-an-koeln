import { quietPage } from './quiet-page.mjs'
import assert from 'node:assert/strict'
import { masterLevels } from '../src/game/levels.ts'
import { solution } from '../src/game/stitch.ts'
import { masterKey } from '../src/game/session.ts'
import { replayClassic } from './modes.mjs'

// Check the rendered paper, independently of the game's internal yaw.
// In reduced motion nothing else on the board moves between these frames.
export async function steering(browser, url, monitor, reduce = true) {
  const page = await quietPage(browser, {
    viewport: { width: 1280, height: 800 },
    reducedMotion: reduce ? 'reduce' : 'no-preference',
    locale: 'de-DE',
  })
  monitor(page)
  const painted = () =>
    page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    )
  try {
    await replayClassic(page)
    await page.goto(url)
    await page.locator('[data-action=master]').click()
    await page.locator('[data-action=start]').click()
    await page.locator('dialog .play').click()
    const pattern = masterLevels[0].pattern
    const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), masterKey)
    const pins = await page.locator('.target').evaluateAll((buttons) =>
      buttons.map((b) => {
        const { left, top, width, height } = b.getBoundingClientRect()
        return {
          x: left + width / 2,
          y: top + height / 2,
          r: parseFloat(b.style.getPropertyValue('--pin')),
        }
      })
    )
    const tap = (n) => page.mouse.click(pins[n].x, pins[n].y)
    const [first, second] = solution(pattern)
    await page.mouse.move(pins[first].x, pins[first].y)
    for (const [part, current] of [pattern.start, first].entries()) {
      if (part) {
        await tap(first)
        if (!reduce) await page.waitForTimeout(510)
      }
      const before = await saved()
      assert.deepEqual(before.route, part ? [first] : [])
      const { x, y, r } = pins[current]
      const originY = y - r * 0.36
      const clip = {
        x: Math.floor(x - 3 * r),
        y: Math.floor(originY - 3 * r),
        width: Math.ceil(6 * r),
        height: Math.ceil(6 * r),
      }
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4
        const dx = Math.cos(angle),
          dy = Math.sin(angle)
        const px = x + dx * 3.1 * r,
          py = originY + dy * 3.1 * r
        assert.ok(
          pins.every((p) => Math.hypot(p.x - px, p.y - py) > 1.55 * r),
          'test pointer is between buttons'
        )
        await page.mouse.move(px, py, { steps: 2 })
        if (!reduce) await page.waitForTimeout(350)
        await painted()
        const image = await page.screenshot({
          clip,
          ...(process.env.STEER_SHOTS
            ? { path: process.env.STEER_SHOTS + '-' + part + '-' + i + '.png' }
            : {}),
        })
        const pixels = await page.evaluate(
          async ({ data, r, x, y, dx, dy }) => {
            const bitmap = await createImageBitmap(
              await (await fetch('data:image/png;base64,' + data)).blob()
            )
            const c = document.createElement('canvas')
            c.width = bitmap.width
            c.height = bitmap.height
            const ctx = c.getContext('2d')
            ctx.drawImage(bitmap, 0, 0)
            const rgba = ctx.getImageData(0, 0, c.width, c.height).data
            const count = (vx, vy) => {
              let bright = 0
              for (let col = 0; col < c.width; col++)
                for (let row = 0; row < c.height; row++) {
                  const a = (col - x) / r,
                    b = (row - y) / r
                  const d = a * vx + b * vy
                  if (d < 1.54 || d > 2.1 || Math.abs(b * vx - a * vy) > 0.21) continue
                  const index = (row * c.width + col) * 4
                  if (rgba[index] > 225 && rgba[index + 1] > 192 && rgba[index + 2] > 138) bright++
                }
              return bright
            }
            return [count(dx, dy), count(-dx, -dy)]
          },
          { data: image.toString('base64'), r, x: x - clip.x, y: originY - clip.y, dx, dy }
        )
        if (process.env.STEER_SHOTS) console.log(part, i, pixels)
        assert.ok(
          pixels[0] > 22 && pixels[0] > pixels[1],
          'paper nose missing at angle ' + i * 45 + '°, ' + pixels
        )
      }
      assert.deepEqual(await saved(), before)
    }
    if (reduce) {
      const { x, y } = pins[first]
      const clip = { x: Math.floor(x) - 70, y: Math.floor(y) - 70, width: 140, height: 140 }
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(840, 416, { steps: 6 })
      await painted()
      const away = await page.screenshot({ clip })
      await page.locator('#game').dispatchEvent('pointercancel', { pointerType: 'mouse', isPrimary: true })
      await painted()
      const returned = await page.screenshot({ clip })
      assert.ok(!returned.equals(away), 'a cancelled drag must redraw the resting plane')
      await page.mouse.up()
      assert.deepEqual((await saved()).route, [first])
    }
    await page.mouse.move(pins[first].x, pins[first].y)
    await page.mouse.down()
    await page.mouse.move(pins[second].x, pins[second].y, { steps: 6 })
    assert.deepEqual((await saved()).route, [first])
    await page.mouse.up()
    assert.deepEqual((await saved()).route, [first, second])
    console.log(
      'OK ·',
      browser.browserType().name(),
      reduce ? 'reduced' : 'animated',
      'mouse steering at 16 positions and drag'
    )
  } finally {
    await page.close()
  }
}
