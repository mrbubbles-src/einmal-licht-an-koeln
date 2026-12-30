// Exercise a first visit, a return visit, an in-flight replay and sound
// interruptions. No global access to the game or changes to its clock.
import { quietPage, silentOutput } from './quiet-page.mjs'
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { muteKey } from '../src/ui/audio.ts'
import { scenes, storyKey } from '../src/game/story.ts'
import { Journey, saveKey, preferenceKey, masterKey } from '../src/game/session.ts'
import { solution } from '../src/game/stitch.ts'
import { words } from '../src/ui/words.ts'
import { wishes } from '../src/ui/wishes.ts'

const server = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = process.env.TEST_URL ?? server.resolvedUrls.local[0]
const failures = []
const value = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name)), key)
const watch = (page) => {
  page.setDefaultTimeout(5800)
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('requestfailed', (r) => failures.push(r.url().slice(0, 128)))
}
const settle = (page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))))
const hit = (page, touch) => async (name) => {
  const selector = '[data-action="' + name + '"]'
  const scope = (await page.locator('dialog').isVisible()) ? page.locator('dialog') : page
  await scope.locator(selector).first()[touch ? 'tap' : 'click']()
}
const panel = (page, name) => page.locator('dialog[open][data-panel="' + name + '"]').waitFor()
const revealed = (page) => page.locator('#stage:not([data-dissolve])').waitFor()
const isMuted = (page) => page.evaluate((k) => sessionStorage.getItem(k) === 'true', muteKey)
const title = async (page) => {
  await page.locator('.cover').waitFor()
  await revealed(page)
  assert.equal(await page.locator('dialog').isVisible(), false)
  assert.equal(await page.locator('[data-action=listen]').count(), 0)
}
async function storyRun(browser, touch) {
  const page = await quietPage(browser, {
    locale: touch ? 'de-AT' : 'en-GB',
    hasTouch: touch,
    isMobile: touch,
    viewport: touch ? { width: 390, height: 753 } : { width: 1216, height: 774 },
  })
  const l = touch ? 0 : 1
  watch(page)
  const press = hit(page, touch)
  try {
    await page.goto(url)
    await panel(page, 'intro')
    assert.equal(await page.locator('html').getAttribute('lang'), l ? 'en' : 'de')
    assert.equal(await value(page, saveKey), null)
    assert.equal(await value(page, masterKey), null)
    assert.equal(await page.locator('.cinema').getAttribute('data-paused'), 'false')
    assert.deepEqual(
      await page.locator('.cinema button').evaluateAll((nodes) => nodes.map((el) => el.dataset.action)),
      ['sound', 'lang-de', 'lang-en', 'story-pause', 'story-skip']
    )
    assert.equal(await page.locator('.cinema').getAttribute('data-reading'), 'false')
    const pending = await page.locator('.cinema .audio-cue').isVisible()
    assert.equal(
      await page.locator('.cinema [data-action=sound]').getAttribute('aria-label'),
      words[pending ? 'soundOn' : 'soundOff'][l]
    )
    assert.equal(await page.locator('.cinema [data-action=sound]').innerText(), '')
    assert.equal(await page.locator('[data-action=story-skip]').innerText(), words.introSkip[l])
    // Neither opening the story nor pausing it creates a draft.
    if (touch) await press('story-pause')
    else await page.keyboard.press('Space')
    assert.equal(await page.locator('.cinema').getAttribute('data-paused'), 'true')
    await settle(page)
    assert.equal(await page.locator('.subtitles').isVisible(), true)
    await page.waitForTimeout(380)
    const frame = await page.screenshot()
    await page.waitForTimeout(330)
    assert.deepEqual((await page.screenshot()).equals(frame), true, 'pause must freeze all animation')
    if (touch) {
      // A phone in landscape can still have Safari's toolbar and tab strip.
      // Keep the 3D view large and the controls on screen when rotating.
      await page.setViewportSize({ width: 844, height: 280 })
      await settle(page)
      const bounds = async (q) => page.locator(q).boundingBox()
      const view = await bounds('.story-view')
      const captions = await bounds('.subtitles')
      assert.ok(view.height > 145 && view.width > 730 && captions.y + captions.height <= view.y + 1)
      assert.ok(captions.x > 93 && captions.x + captions.width < 710)
      await page.setViewportSize({ width: 390, height: 753 })
      await settle(page)
      const portrait = await bounds('.story-view')
      assert.ok(
        portrait.height > 475 &&
          portrait.y >= (await bounds('.subtitles')).y + (await bounds('.subtitles')).height
      )
    } else {
      for (const key of ['ArrowRight', 'ArrowLeft', 'Enter']) {
        await page.keyboard.press(key)
        assert.equal(await page.locator('.cinema').getAttribute('data-page'), '0')
      }
    }
    assert.equal(await page.locator('.cinema').getAttribute('data-page'), '0')
    await press('story-pause')
    const then = Date.now()
    for (const [i, scene] of scenes.entries()) {
      const sceneRoot = page.locator('.cinema[data-page="' + i + '"]')
      await sceneRoot.waitFor({ timeout: 26000 })
      await page.locator(`.cinema[data-page="${i}"][data-reading=true]`).waitFor({ timeout: 8000 })
      assert.equal(await page.locator('.subtitles p').innerText(), scene.words[l])
      assert.equal(
        await page.locator('.subtitles span').innerText(),
        scene.speaker === 'mia' ? 'Mia' : l ? 'Gran' : 'Oma'
      )
      assert.equal(await page.locator('.thread-progress,.story-actions').count(), 0)
      // Compare only the 3D picture, well after the subtitle fade.
      await page.waitForTimeout(510)
      const view = await page.locator('.story-view').boundingBox()
      const still = await page.screenshot({ clip: view })
      await page.waitForTimeout(390)
      assert.ok(!still.equals(await page.screenshot({ clip: view })), 'frozen background on page ' + i)
      assert.equal(await value(page, saveKey), null)
    }
    await page.locator('#stage[data-dissolve=out]').waitFor({ timeout: 15000 })
    assert.equal(await value(page, saveKey), null)
    await page.locator('#stage[data-dissolve=in]').waitFor()
    await page.keyboard.press('Space')
    await revealed(page)
    await page.locator('.target').first().waitFor({ timeout: 15000 })
    const elapsed = (Date.now() - then) / 1000
    assert.ok(elapsed >= 56 && elapsed < 71, 'unexpected voiced intro length ' + elapsed)
    assert.ok(await value(page, storyKey))
    assert.equal(await page.locator('.chapter h2').innerText(), l ? 'Fish Market' : 'Fischmarkt')
    assert.equal(await value(page, masterKey), null)
    const fresh = await value(page, saveKey)
    assert.deepEqual([fresh.index, fresh.solved, fresh.hints, fresh.undone, fresh.route], [0, 0, 0, 0, []])
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'targets')
    // Mia's wish on the roof in the final shot is a real first move.
    const [heart] = new Journey().pattern.hearts
    const target = page.locator(`[data-pin="${heart}"]`)
    const counter = page.locator('.hearts')
    assert.match(await counter.innerText(), /0 \/ 1/)
    assert.equal(await target.getAttribute('aria-disabled'), 'false')
    assert.ok((await target.getAttribute('aria-label')).includes(words.wish[l]))
    await target[touch ? 'tap' : 'click']()
    const draft = await value(page, saveKey)
    assert.deepEqual(draft.route, [heart])
    assert.match(await counter.innerText(), /1 \/ 1/)
    assert.ok((await page.locator('.wish-note').innerText()).includes(wishes(0, l)[0].text))
    await press('pause')
    await press('help')
    await press('guide-about')
    assert.equal(await page.locator('[data-action=guide-about]').innerText(), l ? 'Story' : 'Geschichte')
    await press('intro')
    await panel(page, 'intro')
    await press('story-skip')
    await panel(page, 'guide')
    assert.equal(await page.locator('[data-action=guide-about]').getAttribute('aria-pressed'), 'true')
    await press('close')
    await panel(page, 'pause')
    await press('close')
    assert.deepEqual(await value(page, saveKey), draft)
    assert.equal((await page.locator('.target.open').count()) > 0, true)
    // Older saves didn't have a "seen" flag. They go straight to the title.
    await page.evaluate((k) => localStorage.removeItem(k), storyKey)
    await page.reload()
    await title(page)
    await press('intro')
    await press('story-pause')
    await press('story-skip')
    await title(page)
    assert.deepEqual(await value(page, saveKey), draft)
    await press('start')
    assert.deepEqual(await value(page, saveKey), draft)
    await page.locator('.target').first().waitFor()
    assert.match(await counter.innerText(), /1 \/ 1/)
    await press('undo')
    assert.match(await counter.innerText(), /0 \/ 1/)
    assert.equal(await target.getAttribute('aria-disabled'), 'false')
    await target[touch ? 'tap' : 'click']()
    assert.match(await counter.innerText(), /1 \/ 1/)
    assert.ok((await page.locator('.wish-note').innerText()).includes(wishes(0, l)[0].text))
    console.log(
      'OK · real time',
      elapsed.toFixed(2) + 's',
      touch ? 'touch' : 'keyboard',
      '11 lines → first wish, guide and title replays, resume, undo, collect again'
    )
  } finally {
    await page.close()
  }
}

async function settings(browser, touch) {
  const page = await quietPage(
    browser,
    {
      locale: touch ? 'fr-CA' : 'de-CH',
      reducedMotion: 'reduce',
      isMobile: touch,
      hasTouch: touch,
      viewport: touch ? { width: 320, height: 568 } : { width: 1240, height: 800 },
    },
    { measure: true }
  )
  const l = touch ? 1 : 0,
    press = hit(page, touch)
  watch(page)
  try {
    await page.goto(url)
    await panel(page, 'intro')
    assert.equal(await page.locator('.cinema').getAttribute('data-paused'), 'false')
    assert.equal(await page.locator('html').getAttribute('lang'), l ? 'en' : 'de')
    assert.ok(await page.evaluate(() => !sample.routes.length ||
      (sample.contexts[0]?.state === 'running' && sample.routes.join() === 'playback')))
    if (touch) await press('story-skip')
    else await page.keyboard.press('Escape')
    await title(page)
    assert.equal(await value(page, saveKey), null)
    assert.equal(await value(page, storyKey), true)
    await page.reload()
    await title(page)
    await press('intro')
    await panel(page, 'intro')
    assert.equal(await page.locator('.subtitles p').innerText(), scenes[0].words[l])
    const view = await page.locator('.story-view').boundingBox()
    const still = await page.screenshot({ clip: view })
    await page.waitForTimeout(380)
    assert.ok(still.equals(await page.screenshot({ clip: view })), 'reduced motion moves the camera')
    await press('story-skip')
    await title(page)
    assert.equal(await value(page, saveKey), null)
    await press('log')
    assert.equal(await page.locator('dialog [data-action=backup]').count(), 0)
    await press('close')
    await press('settings')
    assert.equal(await page.locator('button[data-action=lang-auto]').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('.keyboard-settings').isVisible(), !touch)
    const explicit = l ? 'de' : 'en'
    await press('lang-' + explicit)
    await page.reload()
    await title(page)
    assert.equal(await page.locator('html').getAttribute('lang'), explicit)
    await press('settings')
    await press('lang-auto')
    assert.equal(await page.locator('html').getAttribute('lang'), l ? 'en' : 'de')
    assert.equal((await value(page, preferenceKey)).language, 'auto')
    await press('backup')
    await panel(page, 'backup')
    assert.ok(await page.locator('dialog [data-export]').isVisible())
    assert.ok(await page.locator('dialog [data-pick]').isVisible())
    await press('close')
    await panel(page, 'settings')
    if (touch) await page.keyboard.press('Tab')
    await page.locator('.keyboard-settings').waitFor()
    assert.deepEqual(await page.locator('#key-list kbd').allTextContents(), ['H', 'Z', 'M'])
    await press('controls')
    await panel(page, 'guide')
    assert.deepEqual(await page.locator('.key-table .either kbd').allTextContents(), [
      'Enter',
      words.spaceKey[l],
      'Z',
      '⌫',
    ])
    await press('close')
    await panel(page, 'settings')
    const speaker = page.locator('dialog [data-action=sound]')
    assert.equal(await speaker.getAttribute('aria-keyshortcuts'), 'M')
    await page.keyboard.press('m')
    assert.equal(await speaker.innerText(), words.soundKeyOn[l])
    assert.equal(await isMuted(page), true)
    await page.keyboard.press('m')
    assert.equal(await speaker.innerText(), words.soundKeyOff[l])
    await press('shortcuts')
    assert.equal(await speaker.getAttribute('aria-keyshortcuts'), null)
    await page.keyboard.press('m')
    assert.equal(await isMuted(page), false)
    assert.equal(await page.locator('#key-list').innerText(), words.shortcutInfo[l])
    await press('close')
    await press('start')
    assert.equal(await page.locator('[data-action=hint] kbd').count(), 0)
    await page.keyboard.press('p')
    await page.keyboard.press('h')
    assert.equal(await page.locator('dialog').isVisible(), false)
    assert.equal((await value(page, saveKey)).hints, 0)
    await press('settings')
    await press('shortcuts')
    await press('close')
    if (!touch) assert.equal(await page.locator('[data-action=hint] kbd').isVisible(), true)
    await page.keyboard.press('p')
    assert.equal(await page.locator('dialog').isVisible(), false)
    assert.equal(await page.locator('.flight-strip').count(), 0)
    assert.equal((await value(page, saveKey)).route.length, 0)
    await page.keyboard.press('h')
    assert.equal((await value(page, saveKey)).hints, 1)
    // The 320px board puts volume inside Settings to leave room for the chapter name.
    const volume = touch ? 'settings' : 'mixer'
    await press(volume)
    await panel(page, volume)
    const testResult = page.locator('.test-result')
    const probe = async (type) => {
      await press('audioTest')
      await page.waitForFunction(
        (text) => document.querySelector('.test-result').textContent === text,
        words[type][l]
      )
      assert.ok(await testResult.isVisible())
    }
    assert.deepEqual(await page.locator('.mixer input').evaluateAll((nodes) => nodes.map((n) => n.value)), [
      '30',
      '30',
    ])
    await page.evaluate(() => {
      sample.peak = 0
    })
    await probe('audioNotice')
    assert.ok((await page.evaluate(() => sample.peak)) > 0.001)
    assert.equal(await page.evaluate(() => sample.outputPeak), 0)
    assert.equal(await page.evaluate(() => navigator.audioSession.type), 'playback')
    await press('sound')
    await probe('audioMuted')
    assert.equal(await page.evaluate(() => navigator.audioSession.type), 'auto')
    await press('sound')
    for (const name of ['effects', 'music']) await page.locator('input[name="' + name + '"]').press('Home')
    await probe('audioZero')
    assert.equal(await page.evaluate(() => navigator.audioSession.type), 'auto')
    await page.locator('input[name="effects"]').press('ArrowRight')
    await probe('audioNotice')
    await page.locator('input[name="effects"]').press('Home')
    await page.locator('input[name="music"]').press('ArrowRight')
    await probe('audioNotice')
    await page.locator('input[name="music"]').press('PageUp')
    // A late interruption must recover without a gesture. A subsequent
    // touch or key should still use the same graph.
    await press('close')
    await page.evaluate(() => sample.contexts.at(-1).suspend())
    await page.waitForFunction(() => sample.contexts.at(-1).state === 'running')
    if (touch) await page.touchscreen.tap(8, 160)
    else await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => sample.contexts.at(-1).state === 'running')
    await page.evaluate(() => {
      sample.peak = 0
    })
    await page.waitForFunction(() => sample.peak > 0.0001)
    await page.evaluate(() => sample.contexts.at(-1).close())
    await press('settings')
    await probe('audioNotice')
    assert.equal(await page.evaluate(() => sample.contexts.length), 2)
    await page.evaluate(() => dispatchEvent(new Event('pagehide')))
    assert.equal(await page.evaluate(() => navigator.audioSession.type), 'auto')
    await page.evaluate(() => dispatchEvent(new Event('pageshow')))
    assert.equal(await page.evaluate(() => navigator.audioSession.type), 'playback')
    await press('close')
    console.log(
      'OK · skip, locale and settings, keyboard toggle, audio test, mute, zero, suspend, close, background'
    )
  } finally {
    await page.close()
  }
}

async function interruption(browser) {
  const page = await quietPage(
    browser,
    { locale: 'fr-FR', reducedMotion: 'reduce' },
    { measure: true, readOnlySession: true }
  )
  watch(page)
  const press = hit(page, false)
  await page.addInitScript(() => {
    const Original = window.AudioContext
    let first = true
    window.AudioContext = class extends Original {
      constructor(...args) {
        super(...args)
        if (first) {
          first = false
          Object.defineProperty(this, 'state', { get: () => 'interrupted' })
          this.resume = () => Promise.reject(new Error('interrupted'))
        }
      }
    }
  })
  try {
    const preview = new URL(url)
    preview.searchParams.set('lang', 'de')
    await page.goto(preview.href)
    await panel(page, 'intro')
    assert.equal(await page.locator('html').getAttribute('lang'), 'de')
    await page.reload()
    await title(page)
    assert.equal(await value(page, saveKey), null)
    await press('settings')
    await press('lang-auto')
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    // A normal gesture must revive an interrupted device without a sound button.
    await page.waitForFunction(() => sample.contexts.at(-1)?.state === 'running' && sample.peak > 0.0001)
    assert.equal(await page.evaluate(() => sample.contexts.length), 2)
    await press('audioTest')
    const result = async (key) =>
      page.waitForFunction(
        (text) => document.querySelector('.test-result').textContent === text,
        words[key][1]
      )
    await result('audioNotice')
    assert.equal(await page.evaluate(() => sample.contexts.length), 2)
    assert.equal(await value(page, saveKey), null)
    await page.reload()
    await title(page)
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    console.log(
      'OK · interrupted first visit, explicit language → auto, rejected session and automatic audio recovery'
    )
  } finally {
    await page.close()
  }
}

async function muteInOneTab(browser) {
  const context = await browser.newContext({ locale: 'de-DE', reducedMotion: 'reduce' })
  await context.addInitScript(silentOutput, { measure: true })
  try {
    const first = await context.newPage()
    watch(first)
    await first.addInitScript(
      ([prefs, intro]) => {
        if (!localStorage.getItem(prefs)) {
          // The previous version stored the switch with the two mix levels.
          localStorage.setItem(prefs, JSON.stringify({ sound: false, music: 24, effects: 0 }))
          localStorage.setItem(intro, 'true')
        }
      },
      [preferenceKey, storyKey]
    )
    await first.goto(url)
    await title(first)
    await first.locator('h1').click()
    await first.waitForFunction(() => sample.peak > 0.0001)
    await first.keyboard.press('m')
    assert.ok(await isMuted(first))
    await first.reload()
    await title(first)
    await hit(first, false)('settings')
    assert.ok(await isMuted(first))
    assert.equal(await first.evaluate(() => sample.contexts.length), 0)
    const second = await context.newPage()
    watch(second)
    await second.goto(url)
    await title(second)
    await hit(second, false)('start')
    await second.waitForFunction(() => sample.peak > 0.0001)
    assert.equal(await isMuted(second), false)
    assert.equal(await second.evaluate(() => sample.contexts.length), 1)
    await hit(second, false)('settings')
    assert.equal(await second.locator('dialog input[name=music]').inputValue(), '24')
    assert.equal(await second.locator('dialog input[name=effects]').inputValue(), '0')
    assert.ok(await isMuted(first))
    console.log('OK · mute survives reload in its tab only, persistent mix and legacy mute on next visit')
  } finally {
    await context.close()
  }
}

async function concurrentStart(browser) {
  const context = await browser.newContext({ locale: 'de-DE', reducedMotion: 'reduce' })
  await context.addInitScript(silentOutput, { measure: true })
  try {
    const first = await context.newPage()
    watch(first)
    await first.goto(url)
    await panel(first, 'intro')
    const other = await context.newPage()
    watch(other)
    await other.goto(url)
    await title(other)
    await hit(other, false)('start')
    await other.locator('[data-pin="0"]').click()
    const draft = await value(other, saveKey)
    assert.deepEqual(draft.route, [0])
    await other.close()
    const press = hit(first, false)
    await press('story-skip')
    await title(first)
    assert.deepEqual(await value(first, saveKey), draft)
    await press('start')
    await first.locator('.target').first().waitFor()
    assert.deepEqual(await value(first, saveKey), draft)
    console.log('OK · finishing the first intro preserves a flight started in another tab')
  } finally {
    await context.close()
  }
}

// Returning from the opening rebuilds the district's meshes. Its trees,
// window colours and stitch progress must match the view before the replay.
async function cityAfterReplay(browser, touch) {
  const page = await quietPage(browser, {
    locale: touch ? 'de-DE' : 'en-GB',
    reducedMotion: 'reduce',
    hasTouch: touch,
    isMobile: touch,
    viewport: touch ? { width: 844, height: 280 } : { width: 1200, height: 743 },
  })
  const press = hit(page, touch)
  watch(page)
  try {
    const journey = new Journey()
    while (journey.save.index < (touch ? 29 : 18)) {
      for (const pin of solution(journey.pattern)) assert.ok(journey.move(pin))
      assert.ok(journey.next())
    }
    journey.save.introduced.fill(true)
    for (const pin of solution(journey.pattern).slice(0, 11)) assert.ok(journey.move(pin))
    await page.addInitScript(
      ([key, prefs, book]) => {
        localStorage.setItem(key, JSON.stringify(book))
        localStorage.setItem(prefs, JSON.stringify({ music: 0, effects: 0 }))
      },
      [saveKey, preferenceKey, journey.save]
    )
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)
    await press('start')
    const board = async () => {
      await press('close')
      await page.mouse.move(2, 2)
      await settle(page)
      return page.screenshot()
    }
    await press('pause')
    const original = await board()
    const saved = await value(page, saveKey)
    await press('pause')
    await press('help')
    await press('guide-about')
    await press('intro')
    await press('story-skip')
    await press('close')
    assert.ok(original.equals(await board()), 'district changed during replay')
    assert.deepEqual(await value(page, saveKey), saved)
    console.log('OK · identical district and 11-stitch route after intro replay')
  } finally {
    await page.close()
  }
}

async function run(engine) {
  const browser = await engine.launch({
    args:
      engine === chromium
        ? [
            '--mute-audio',
            '--enable-gpu',
            '--enable-unsafe-swiftshader',
            '--autoplay-policy=user-gesture-required',
          ]
        : [],
  })
  try {
    console.log(engine.name())
    await cityAfterReplay(browser, engine === webkit)
    await concurrentStart(browser)
    await muteInOneTab(browser)
    await interruption(browser)
    await settings(browser, engine === webkit)
    await storyRun(browser, engine === webkit)
  } finally {
    await browser.close()
  }
}
try {
  for (const engine of [chromium, webkit])
    if (!process.env.STORY_ENGINE || process.env.STORY_ENGINE === engine.name()) await run(engine)
  assert.deepEqual(failures, [])
} finally {
  if (server) await server.close()
}
