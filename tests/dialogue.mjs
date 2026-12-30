// Listen upstream of quietPage's zero gain. The two voices must follow the
// existing music graph, including late autoplay, pause and panel changes.
import { strict as assert } from 'node:assert'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { quietPage } from './quiet-page.mjs'
import { preferenceKey } from '../src/game/session.ts'
import { scenes } from '../src/game/story.ts'

const server = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = process.env.TEST_URL ?? server.resolvedUrls.local[0]

async function check(browser, touch) {
  const page = await quietPage(
    browser,
    {
      viewport: touch ? { width: 390, height: 844 } : { width: 1216, height: 774 },
      locale: touch ? 'en-GB' : 'de-DE',
      hasTouch: touch,
      isMobile: touch,
    },
    { measure: true }
  )
  const problems = []
  page.on('pageerror', (err) => problems.push(err.message))
  page.setDefaultTimeout(9500)
  await page.addInitScript((key) => {
    // Isolate voices, leaving the normal default level for speech.
    if (!location.href.startsWith('about:') && !localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify({ music: 0, effects: 30, mixVersion: 1 }))
    const original = AudioBufferSourceNode.prototype.start
    const voices = []
    window.spoken = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 40) {
        if (!voices.includes(this.buffer)) voices.push(this.buffer)
        const shot = {
          from: args[1],
          length: args[2],
          clock: this.context.currentTime,
          voice: voices.indexOf(this.buffer),
          ended: false,
        }
        spoken.push(shot)
        this.addEventListener('ended', () => {
          shot.ended = true
        })
      }
      return original.apply(this, args)
    }
  }, preferenceKey)
  const click = async (action) =>
    page
      .locator('dialog[open] [data-action="' + action + '"]')
      .first()
      [touch ? 'tap' : 'click']()
  const checkLevel = async () => {
    await page.waitForFunction(() => sample.peak > 0.004)
    assert.equal(await page.evaluate(() => sample.outputPeak), 0)
    assert.equal(await page.evaluate(() => sample.contexts.length), 1)
  }
  try {
    await page.goto(url)
    await page.locator('.cinema[data-reading=true]').waitFor()
    if (await page.locator('.audio-cue').count()) {
      // The film proceeds on its own. Even late in the first shot it must
      // still be possible to hear Mia's complete opening question.
      await page.waitForTimeout(6300)
      assert.equal(await page.locator('.cinema').getAttribute('data-page'), '0')
      assert.equal(await page.evaluate(() => spoken.length), 0)
    }
    if (touch) await page.touchscreen.tap(111, 375)
    else await page.mouse.click(612, 524)
    await checkLevel()
    const original = await page.evaluate(() => spoken)
    assert.equal(original.length, 1)
    assert.equal(original[0].from, 0)
    assert.equal(original[0].length, scenes[0].length)
    await click('story-pause')
    await page.waitForFunction(() => spoken[0].ended)
    await page.waitForTimeout(275)
    await page.evaluate(() => {
      sample.peak = 0
    })
    await page.waitForTimeout(380)
    assert.equal(await page.evaluate(() => sample.peak), 0, 'paused dialogue leaked')
    await click('story-pause')
    await page.waitForFunction(() => spoken.length >= 2)
    const second = await page.evaluate(() => spoken[1])
    assert.ok(second.from > 0.05 && second.from < 4.8)
    assert.ok(Math.abs(second.from + second.length - scenes[0].length) < 0.01)
    await checkLevel()
    await click('story-skip')
    await page.waitForFunction(() => spoken.every((s) => s.ended))
    await page.locator('#stage:not([data-dissolve]) .open-intro').waitFor()
    await page.locator('.open-intro')[touch ? 'tap' : 'click']()
    await page.waitForFunction(() => spoken.length === 3)
    await page.evaluate(() => {
      sample.peak = 0
    })
    await checkLevel()
    await click('sound')
    await page.waitForFunction(() => spoken[2].ended)
    await page.waitForTimeout(370)
    await page.evaluate(() => {
      sample.peak = 0
    })
    await page.waitForTimeout(390)
    assert.equal(await page.evaluate(() => sample.peak), 0)
    await click('sound')
    await checkLevel()
    await page.waitForFunction(() => spoken.length >= 5, null, { timeout: 17200 })
    const final = await page.evaluate(() => spoken)
    assert.equal(final.length, 5)
    assert.ok(final[2].from === 0 && final[3].from > 0)
    assert.equal(final[4].from, scenes[1].offset)
    assert.equal(final[4].length, scenes[1].length)
    assert.ok(final.slice(0, 4).every((s) => s.ended))
    // Switch on Gran's first line. A second channel or a change to the
    // subtitles alone would leave the wrong recording in the room.
    const originalLanguage = touch ? 'en' : 'de'
    const other = touch ? 'de' : 'en'
    const selected = () => page.locator('.story-languages [aria-pressed=true]').getAttribute('lang')
    assert.equal(await selected(), originalLanguage)
    for (const [code, name] of [
      ['de', 'Deutsch'],
      ['en', 'English'],
    ]) {
      const language = page.getByRole('button', { name: code.toUpperCase() + ' · ' + name, exact: true })
      assert.equal(await language.innerText(), code.toUpperCase())
    }
    await click('lang-' + other)
    await page.waitForFunction(() => spoken[4].ended && spoken.length === 6)
    assert.equal(await selected(), other)
    assert.equal(await page.locator('html').getAttribute('lang'), other)
    assert.equal(await page.locator('.subtitles p').innerText(), scenes[1].words[touch ? 0 : 1])
    const translation = await page.evaluate(() => spoken[5])
    assert.equal(translation.voice, 1)
    assert.equal(translation.from, scenes[1].offset)
    assert.equal(translation.length, scenes[1].length)
    await page.evaluate(() => {
      sample.peak = 0
    })
    await checkLevel()
    await click('lang-' + other)
    assert.equal(await page.evaluate(() => spoken.length), 6, 'same language restarted dialogue')
    await click('story-pause')
    await page.waitForFunction(() => spoken[5].ended)
    await click('lang-' + originalLanguage)
    await page.waitForTimeout(320)
    assert.equal(await page.locator('.cinema').getAttribute('data-paused'), 'true')
    assert.equal(await page.evaluate(() => spoken.length), 6)
    await click('story-pause')
    await page.waitForFunction(() => spoken.length === 7)
    const rewind = await page.evaluate(() => spoken[6])
    assert.equal(rewind.voice, 0)
    assert.equal(rewind.from, scenes[1].offset)
    await click('lang-' + other)
    await page.waitForFunction(() => spoken[6].ended && spoken.length === 8)
    assert.equal(await page.evaluate(() => spoken[7].voice), 1)
    assert.equal(
      await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).language, preferenceKey),
      other
    )
    await click('story-skip')
    await page.waitForFunction(() => spoken.every((s) => s.ended))
    await page.locator('#stage:not([data-dissolve]) .open-intro').waitFor()
    await page.reload()
    await page.locator('.open-intro').waitFor()
    assert.equal(await page.locator('html').getAttribute('lang'), other)
    assert.deepEqual(problems, [])
    console.log(
      'OK ·',
      browser.browserType().name(),
      touch ? 'en' : 'de',
      'two languages, one context, pause, skip, replay, mute, switch and reload'
    )
  } finally {
    await page.close()
  }
}
// Emulate a device that can only present a new picture every 100 ms.
// The audio clock must continue to set the pace of the conversation.
async function slowScreen(browser) {
  const page = await quietPage(
    browser,
    { locale: 'de-DE', viewport: { width: 390, height: 760 }, hasTouch: true },
    { measure: true }
  )
  try {
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window)
      window.requestAnimationFrame = (draw) => {
        const requested = performance.now()
        return raf(function next(now) {
          if (now - requested < 93) return raf(next)
          draw(now)
        })
      }
      window.lines = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.duration > 40)
          lines.push({ time: this.context.currentTime, from: args[1], length: args[2] })
        return start.apply(this, args)
      }
    })
    await page.goto(url)
    await page.locator('.cinema').waitFor()
    await page.touchscreen.tap(118, 355)
    await page.waitForFunction(() => lines.length >= 3, null, { timeout: 24500 })
    const replies = await page.evaluate(() => lines)
    for (let i = 0; i < 3; i++) {
      const line = replies[i]
      assert.equal(line.from, scenes[i].offset)
      assert.equal(line.length, scenes[i].length)
      if (i) {
        const previous = replies[i - 1]
        const gap = line.time - previous.time - previous.length
        // Both takes already include a breath. Do not count those twice.
        assert.ok(gap >= -0.03 && gap < 0.6, 'extra hold between voice clips ' + gap)
      }
    }
    assert.equal(await page.evaluate(() => sample.outputPeak), 0)
    console.log('OK ·', browser.browserType().name(), 'complete replies on a 10 fps display')
  } finally {
    await page.close()
  }
}
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch({
      args:
        engine === chromium
          ? [
              '--mute-audio',
              '--enable-gpu',
              '--enable-unsafe-swiftshader',
              '--autoplay-policy=document-user-activation-required',
            ]
          : [],
    })
    try {
      await check(browser, engine === webkit)
      await slowScreen(browser)
    } finally {
      await browser.close()
    }
  }
} finally {
  await server?.close()
}
