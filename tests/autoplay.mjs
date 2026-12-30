// Run in isolated browsers. Inspect the game's real signal before a test-only
// gain of zero and verify silence on the device side of that gain.
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { quietPage } from './quiet-page.mjs'
import { storyKey } from '../src/game/story.ts'
import { preferenceKey } from '../src/game/session.ts'
import { muteKey } from '../src/ui/audio.ts'

const server = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = process.env.TEST_URL ?? server.resolvedUrls.local[0]
async function check(browser, policy, scenario) {
  const touch = scenario === 'tap'
  const page = await quietPage(
    browser,
    {
      isMobile: touch,
      hasTouch: touch,
      viewport: touch ? { width: 320, height: 568 } : { width: 1180, height: 780 },
      locale: touch ? 'de-DE' : 'en-GB',
    },
    { measure: true }
  )
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(7500)
  try {
    await page.addInitScript(
      ({ scenario, storyKey, preferenceKey, muteKey }) => {
        if (scenario === 'home' || scenario === 'mixer') localStorage.setItem(storyKey, 'true')
        if (scenario === 'silent') sessionStorage.setItem(muteKey, 'true')
        if (scenario === 'zero')
          localStorage.setItem(preferenceKey, JSON.stringify({ music: 0, effects: 0, mixVersion: 1 }))
        if (scenario === 'background') {
          let hidden = true
          Object.defineProperty(document, 'hidden', { get: () => hidden })
          window.addEventListener(
            'load',
            () =>
              setTimeout(() => {
                window.beforeShow = sample.contexts.length
                hidden = false
                document.dispatchEvent(new Event('visibilitychange'))
              }, 300),
            { once: true }
          )
        }
      },
      { scenario, storyKey, preferenceKey, muteKey }
    )
    await page.goto(url)
    // Browser automation can activate a tab by running a script in its main world.
    // Let visibilitychange and the autoplay decision happen entirely on their own.
    // Even locator.waitFor() can grant activation in Chromium. Wait outside
    // the page until the notice has given way to the story or the title.
    if (policy !== 'automatic' && !['silent', 'zero'].includes(scenario))
      await page.waitForTimeout(scenario === 'background' ? 5100 : 4650)
    await page.locator(['home', 'mixer'].includes(scenario) ? '.cover' : '.cinema').waitFor()
    if (scenario === 'background') assert.equal(await page.evaluate(() => window.beforeShow), 0)
    const cue = page.locator('.audio-cue:visible')
    if (scenario === 'silent' || scenario === 'zero') {
      await page.mouse.click(410, 256)
      await page.waitForTimeout(900)
      assert.equal(await cue.count(), 0)
      assert.equal(await page.evaluate(() => sample.peak), 0)
      assert.equal(await page.evaluate(() => sample.contexts.length), 0)
      return
    }
    if (scenario !== 'quick') {
      await page.waitForFunction(() => sample.peak > 0.0001 || !!document.querySelector('.audio-cue'))
      const waiting = (await cue.count()) > 0
      if (policy === 'automatic') assert.equal(waiting, false)
      if (policy === 'gesture' && !url.startsWith('file:'))
        assert.ok(waiting, 'chrome should wait in a fresh restricted profile')
      if (waiting) {
        assert.equal(await page.evaluate(() => sample.peak), 0)
        assert.equal(await page.evaluate(() => sample.contexts.length), 1)
        if (scenario === 'intro') {
          // The first caption and the autoplay notice share the top margin.
          // Exercise the tablet and shallow landscape breakpoints before activation.
          await page.evaluate(() => document.fonts.ready)
          for (const [width, height] of [
            [1150, 793],
            [1133, 455],
            [561, 466],
            [1180, 780],
          ]) {
            await page.setViewportSize({ width, height })
            const free = await cue.evaluate((el) => {
              const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
              const hint = el.getBoundingClientRect()
              const text = rect('.subtitles')
              return (
                (hint.right <= text.left || hint.bottom <= text.top) &&
                hint.bottom <= rect('.story-view').top &&
                rect('.subtitles span').top >= 0
              )
            })
            assert.ok(free, `autoplay notice or speaker name out of place at ${width}×${height}`)
          }
        }
      }
      if (!waiting && (scenario === 'speaker' || scenario === 'mute')) return
    }

    if (scenario === 'tap') await page.touchscreen.tap(155, 242)
    else if (scenario === 'keyboard') await page.keyboard.press('Tab')
    else if (scenario === 'mute') {
      await page.keyboard.press('m')
      assert.equal(await page.evaluate((k) => sessionStorage.getItem(k), muteKey), 'true')
      await page.waitForTimeout(320)
      assert.equal(await page.evaluate(() => sample.peak), 0)
      await page.keyboard.press('m')
    } else if (scenario === 'speaker' || scenario === 'quick')
      await page.locator('.cinema [data-action=sound]').click()
    else if (scenario === 'home') await page.locator('[data-action=start]').click()
    else if (scenario === 'mixer') {
      // The first click both unlocks audio and opens the mixer, even
      // when the speaker icon changes under the pointer.
      await page.locator('[data-action=mixer]').first().click()
      assert.equal(await page.locator('dialog input[name=music]').inputValue(), '30')
    }
    else await page.mouse.click(406, 225)

    await page.waitForFunction(() => sample.peak > 0.0001 && sample.contexts.at(-1)?.currentTime > 0.11)
    assert.equal(await cue.count(), 0)
    assert.equal(await page.evaluate(() => sample.contexts.length), 1)
    assert.notEqual(await page.evaluate((k) => sessionStorage.getItem(k), muteKey), 'true')
  } finally {
    const levels = await page.evaluate(() => [sample.peak, sample.outputPeak])
    assert.equal(levels[1], 0)
    assert.deepEqual(errors, [])
    console.log(
      'meter',
      browser.browserType().name(),
      policy,
      scenario,
      'signal',
      levels[0].toFixed(4),
      'output',
      levels[1]
    )
    await page.close()
  }
}

try {
  for (const [engine, policy, args] of [
    [chromium, 'automatic', ['--autoplay-policy=no-user-gesture-required']],
    [chromium, 'gesture', ['--autoplay-policy=document-user-activation-required']],
    [webkit, 'native', []],
  ]) {
    const browser = await engine.launch({
      args:
        engine === chromium
          ? ['--mute-audio', '--enable-gpu', '--enable-unsafe-swiftshader', ...args]
          : args,
    })
    try {
      const cases = ['intro', 'home', 'background', 'silent', 'zero']
      if (policy !== 'automatic') cases.push('keyboard', 'speaker', 'tap', 'mute', 'mixer')
      if (policy === 'gesture' && !url.startsWith('file:')) cases.push('quick')
      for (const scenario of cases) await check(browser, policy, scenario)
    } finally {
      await browser.close()
    }
  }
} finally {
  if (server) await server.close()
}
