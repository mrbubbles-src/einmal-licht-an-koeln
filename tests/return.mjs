// Real Web Audio graphs with a silent destination. Only the lifecycle
// notifications and the device failures following them are simulated.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { quietPage } from './quiet-page.mjs'
import { storyKey } from '../src/game/story.ts'
import { muteKey } from '../src/ui/audio.ts'

const server = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = process.env.TEST_URL ?? server.resolvedUrls.local[0]

async function check(browser, automatic) {
  const page = await quietPage(
    browser,
    { locale: automatic ? 'en-US' : 'de-DE', viewport: { width: 390, height: 750 }, hasTouch: true, isMobile: true },
    { measure: true }
  )
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(7500)
  await page.addInitScript((key) => {
    let hidden = false
    Object.defineProperty(document, 'hidden', { get: () => hidden })
    window.switchApp = (away) => {
      hidden = away
      sample.peak = 0
      document.dispatchEvent(new Event('visibilitychange'))
      if (!hidden) {
        for (let i = 0; i < 3; i++) dispatchEvent(new Event('focus'))
        dispatchEvent(new Event('pageshow'))
      }
    }
    const start = AudioBufferSourceNode.prototype.start
    window.dialogue = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 40) dialogue.push(args[1])
      return start.apply(this, args)
    }
    window.addEventListener('load', () => {
      const t = performance.now()
      const timer = setInterval(() => {
        if (document.querySelector('.overture')) {
          sample.earlyStory = !!localStorage.getItem(key) || dialogue.length > 0
          sample.notice = document.querySelector('.overture strong').textContent
          sample.earlyMusic = sample.peak
        } else {
          sample.duration = performance.now() - t
          clearInterval(timer)
        }
      }, 50)
    })
  }, storyKey)
  const checkPlaying = async (count) => {
    await page.waitForFunction(
      (n) => sample.contexts.length === n && sample.contexts.at(-1)?.state === 'running' && sample.peak > 0.0001,
      count
    )
    assert.equal(await page.evaluate(() => sample.contexts.filter((c) => c.state !== 'closed').length), 1)
    assert.equal(await page.evaluate(() => sample.outputPeak), 0)
  }
  try {
    await page.goto(url)
    if (automatic) await page.waitForTimeout(4750)
    else {
      await page.locator('.overture').waitFor()
      await page.waitForTimeout(210)
      await page.touchscreen.tap(155, 330)
    }
    await page.locator('.cinema').waitFor()
    await page.waitForFunction(() => dialogue.length === 1 && sample.duration > 0)
    const { earlyStory, notice, duration, earlyMusic } = await page.evaluate(() => {
      const { earlyStory, notice, duration, earlyMusic } = sample
      return { earlyStory, notice, duration, earlyMusic }
    })
    assert.equal(earlyStory, false)
    assert.equal(notice, automatic ? 'With music and voices' : 'Mit Musik und Stimmen')
    if (automatic) {
      assert.ok(duration > 3150 && duration < 6300)
      assert.ok(earlyMusic > 0.0001)
    } else assert.ok(duration < 2700)
    await checkPlaying(1)
    await page.waitForTimeout(350)
    await page.evaluate(() => switchApp(true))
    await page.waitForFunction(() => sample.contexts[0].state === 'suspended')
    assert.equal(await page.evaluate(() => navigator.audioSession.type), 'auto')
    await page.waitForTimeout(710)
    assert.equal(await page.evaluate(() => sample.contexts[0].state), 'suspended')
    await page.evaluate(() => switchApp(false))
    await page.waitForFunction(() => dialogue.length === 2)
    await checkPlaying(1)
    const [opening, resumed] = await page.evaluate(() => dialogue)
    assert.ok(opening === 0 && resumed > 0.1 && resumed < 3.2)
    assert.equal(await page.evaluate(() => navigator.audioSession.type), 'playback')
    assert.equal(await page.locator('.overture').count(), 0)
    await page.locator('[data-action=story-skip]').click()
    await page.locator('.cover').waitFor()

    // The device can suspend a moment after the tab is already in front.
    await page.evaluate(async () => {
      switchApp(true)
      switchApp(false)
      await new Promise((resolve) => setTimeout(resolve, 750))
      await sample.contexts[0].suspend()
      sample.peak = 0
    })
    await checkPlaying(1)

    // A frozen clock must be caught even if state continues to say running.
    await page.evaluate(() => {
      const ctx = sample.contexts[0]
      switchApp(true)
      Object.defineProperty(ctx, 'currentTime', { value: ctx.currentTime })
      switchApp(false)
    })
    await checkPlaying(2)
    await page.evaluate(() => {
      sample.peak = 0
    })
    await page.waitForTimeout(850)
    assert.ok(await page.evaluate(() => sample.peak > 0.0001 && sample.contexts.at(-1).currentTime > 0.2))
    assert.equal(await page.evaluate(() => sample.contexts.length), 2)
    assert.equal(await page.evaluate(() => sample.contexts[0].state), 'closed')

    // Returning before the OS gives the device back should not destroy a
    // healthy graph. First resume is denied, next one works without input.
    await page.evaluate(async () => {
      switchApp(true)
      const ctx = sample.contexts.at(-1)
      await ctx.suspend()
      const resume = ctx.resume.bind(ctx)
      const until = performance.now() + 250
      ctx.resume = () => performance.now() < until ? Promise.reject(new Error('busy')) : resume()
      switchApp(false)
    })
    await checkPlaying(2)
    await page.keyboard.press('m')
    await page.waitForTimeout(380)
    await page.evaluate(() => {
      switchApp(true)
      switchApp(false)
    })
    await page.waitForTimeout(1250)
    assert.equal(await page.evaluate(() => sample.peak), 0)
    assert.equal(await page.evaluate((k) => sessionStorage.getItem(k), muteKey), 'true')
    assert.equal(await page.evaluate(() => sample.contexts.at(-1).state), 'suspended')
    assert.equal(await page.evaluate(() => navigator.audioSession.type), 'auto')
    assert.deepEqual(errors, [])
    console.log('OK', browser.browserType().name(), automatic ? 'autoplay' : 'tap', 'notice, voice offset', resumed.toFixed(2), 'late interruption, frozen clock, busy device, mute')
  } finally {
    await page.close()
  }
}

try {
  for (const [engine, automatic] of [[chromium, true], [chromium, false], [webkit, false]]) {
    const browser = await engine.launch({
      args: engine === chromium ? [
        '--mute-audio', '--enable-gpu', '--enable-unsafe-swiftshader',
        '--autoplay-policy=' + (automatic ? 'no-user-gesture-required' : 'document-user-activation-required'),
      ] : [],
    })
    try {
      await check(browser, automatic)
    } finally {
      await browser.close()
    }
  }
} finally {
  if (server) await server.close()
}
