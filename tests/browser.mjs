import { quietPage } from './quiet-page.mjs'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { muteKey } from '../src/ui/audio.ts'
import { words } from '../src/ui/words.ts'
import { wishes } from '../src/ui/wishes.ts'
import { books, replayClassic } from './modes.mjs'
import { steering } from './steering.mjs'
import { campaign, quietPause } from './campaign.mjs'
import { saveKey, masterKey, preferenceKey } from '../src/game/session.ts'
import {
  levels as classicLevels,
  masterLevels,
  nightfall,
  perDistrict,
  districts,
} from '../src/game/levels.ts'
import { solution, history } from '../src/game/stitch.ts'

// Exercises actual controls and GPU output. No debug hooks or route injection.
const master = process.argv.includes('--master')
const levels = master ? masterLevels : classicLevels
const local = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = process.env.TEST_URL ?? local.resolvedUrls.local[0]
const failures = []
const visible = (page, q) => page.locator(q).first().waitFor({ state: 'visible' })
const saved = (page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)), master ? masterKey : saveKey)
const soundOn = (page) => page.evaluate((key) => sessionStorage.getItem(key) !== 'true', muteKey)
const preferences = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), preferenceKey)
const played = async (page, expected) => assert.deepEqual((await saved(page))?.route ?? [], expected)
const pin = (page, i) => page.locator('[data-pin="' + i + '"]')
const action = (page, id) => page.locator('[data-action="' + id + '"]').first()
const centre = async (locator) => {
  const box = await locator.boundingBox()
  assert.ok(box, 'Control must be visible')
  return [box.x + box.width / 2, box.y + box.height / 2]
}
async function load(page) {
  await page.goto(url)
  if (!master) {
    await action(page, 'story-skip').click()
    await page.locator('#stage:not([data-dissolve])').waitFor()
  }
  await visible(page, '[data-action=start]')
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('#loading').isVisible(), false)
}
function watch(page) {
  page.setDefaultTimeout(7500)
  page.on('pageerror', (err) => failures.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(msg.text().slice(0, 512))
  })
  page.on('response', (resp) => {
    if (resp.status() >= 400) failures.push(resp.url())
  })
  page.on('request', (req) => {
    const location = new URL(req.url())
    if (location.protocol.startsWith('http') && location.origin !== new URL(url).origin)
      failures.push('External request ' + location.origin)
  })
}

async function checkControls(page) {
  const issues = await page.evaluate(async () => {
    // setViewportSize can resolve after innerWidth changes but before resize
    // reaches the game. Check the first layout a player can interact with.
    await new Promise((resolve) => requestAnimationFrame(resolve))
    const problems = []
    const boxes = [...document.querySelectorAll('button:not(dialog button),h1,.chapter,.prompt')]
      .map((el) => {
        const r = el.getBoundingClientRect()
        const name = el.getAttribute('aria-label') || el.textContent.trim()
        if (!r.width || !r.height) return null
        if (r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2)
          problems.push('out of bounds ' + name)
        const x = r.left + r.width / 2,
          y = r.top + r.height / 2
        const hit = document.elementFromPoint(x, y)
        if (el.matches('button') && !el.contains(hit)) problems.push('covered ' + name)
        return { el, r, name }
      })
      .filter(Boolean)
    const group = (selector) => boxes.filter((a) => a.el.matches(selector))
    for (const { r, name } of group('.chapter, h1, .prompt'))
      for (const b of group('.system button,.target,.actions button')) {
        if (
          Math.min(r.right, b.r.right) - Math.max(r.left, b.r.left) > 2 &&
          Math.min(r.bottom, b.r.bottom) - Math.max(r.top, b.r.top) > 2
        )
          problems.push('overlap ' + name + ' and ' + b.name)
      }
    const title = document.querySelector('.brand h1')
    const motto = document.querySelector('.brand .motto')
    if (title && motto && matchMedia('(max-aspect-ratio: 104/100)').matches) {
      const city = title.querySelector('em')
      const shadow = parseFloat(getComputedStyle(city).fontSize) * 0.13
      const gap = motto.getBoundingClientRect().top - city.getBoundingClientRect().bottom - shadow
      if (gap < 12) problems.push('title too close to motto: ' + gap)
    }
    return problems
  })
  assert.deepEqual(issues, [])
}

async function controls(browser) {
  const page = await quietPage(browser, {
    locale: 'de-DE',
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  })
  watch(page)
  const click = (id) => action(page, id).click()
  const key = (name) => page.keyboard.press(name)
  await load(page)
  assert.equal(await page.locator('html').getAttribute('lang'), 'de')
  await click('settings')
  await click('lang-en')
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  await click('lang-de')
  await key('Escape')
  await click('mixer')
  await visible(page, 'dialog .mixer')
  const music = page.locator('dialog input[name=music]')
  const effects = page.locator('dialog input[name=effects]')
  assert.equal(await music.inputValue(), '30')
  assert.equal(await effects.inputValue(), '30')
  await click('sound')
  assert.equal(await soundOn(page), false)
  await click('sound')
  assert.equal(await soundOn(page), true)
  await music.press('Home')
  assert.equal((await preferences(page)).music, 0)
  assert.equal((await preferences(page)).effects, 30)
  await music.press('End')
  await effects.press('ArrowLeft')
  assert.equal((await preferences(page)).music, 100)
  assert.equal((await preferences(page)).effects, 29)
  await key('Escape')
  await page.reload()
  await click('mixer')
  assert.equal(await music.inputValue(), '100')
  assert.equal(await effects.inputValue(), '29')
  await key('Escape')
  await click('help')
  await visible(page, 'dialog .book')
  await key('Escape')
  await click('settings')
  await click('motion')
  assert.equal((await preferences(page)).reduce, false)
  await click('motion')
  await key('Escape')
  await page.locator('dialog').waitFor({ state: 'hidden' })
  await click('start')
  await key('m')
  assert.equal(await soundOn(page), false)
  await key('m')
  const [wish] = levels[0].pattern.hearts
  assert.match(await page.locator('.hearts').innerText(), /0 \/ 1/)
  await pin(page, wish).click()
  assert.match(await page.locator('.hearts').innerText(), /1 \/ 1/)
  assert.match(await page.locator('.wish-note').innerText(), /Waffel/)
  await key('z')
  assert.match(await page.locator('.hearts').innerText(), /0 \/ 1/)
  await key('ArrowRight')
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.pin), '3')
  await key('Enter')
  await played(page, [3])
  await key('z')
  await played(page, [])
  const [a, b] = await centre(pin(page, 1))
  const [x, y] = await centre(pin(page, 0))
  await page.mouse.move(a, b)
  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 10 })
  await page.mouse.up()
  await played(page, [0])
  await page.mouse.click(a, b)
  assert.match(await page.locator('.prompt').innerText(), /vernäht/)
  await played(page, [0])
  await key('Escape')
  await visible(page, 'dialog [data-action=home]')
  await click('help')
  await visible(page, 'dialog .book')
  await key('Escape')
  await visible(page, 'dialog [data-action=home]')
  await click('new')
  await page.locator('dialog .pane-actions [data-action=close]').click()
  await visible(page, 'dialog [data-action=home]')
  await key('Escape')
  await page.locator('dialog').waitFor({ state: 'hidden' })
  await played(page, [0])
  await page.reload()
  await click('start')
  assert.match(await page.locator('.meter').innerText(), /^1 \/ 6/)
  page.once('dialog', (dialog) => dialog.dismiss())
  await click('reset')
  await played(page, [0])
  page.once('dialog', (dialog) => dialog.accept())
  await click('reset')
  await played(page, [])
  for (const to of solution(levels[0].pattern)) await pin(page, to).click()
  await visible(page, '.reward')
  await page.reload()
  await click('start')
  await click('next')
  const detour = [2, 4, 5, 6, 7, 4, 3, 2]
  for (const to of detour) await pin(page, to).click()
  await visible(page, '.danger')
  await key('h')
  assert.match(await action(page, 'hint').innerText(), /^5 lösen\s*H?$/)
  await played(page, detour)
  await key('h')
  await played(page, [2, 4, 5])
  assert.equal(await page.evaluate(() => document.activeElement.dataset.pin), '0')
  await key('Enter')
  await played(page, [2, 4, 5, 0])
  await click('pause')
  await click('home')
  await click('start')
  await played(page, [2, 4, 5, 0])
  assert.equal((await saved(page)).spent[0], 1)
  await click('pause')
  await click('new')
  await click('restart')
  assert.equal((await saved(page)).spent[0], 0)
  assert.ok((await saved(page)).records[0]?.length)
  assert.equal((await saved(page)).index, 0)
  await played(page, [])
  const contextTest = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const extension = gl.getExtension('WEBGL_lose_context')
    if (!extension) return false
    extension.loseContext()
    setTimeout(() => extension.restoreContext(), 360)
    return true
  })
  if (contextTest) {
    await visible(page, '#loading')
    await page.locator('#loading').waitFor({ state: 'hidden' })
    await pin(page, 0).click()
    await played(page, [0])
  }
  await page.close()
  console.log(
    'OK · drag, keyboard, pause, persistence, invalid stitch, multi-undo, reset, WebGL restore =',
    contextTest
  )
}

async function limited(browser) {
  const page = await quietPage(browser, {
    locale: 'de-DE',
    viewport: { width: 320, height: 568 },
    hasTouch: true,
  })
  watch(page)
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new Error('Storage unavailable')
      },
    })
    Object.defineProperty(window, 'AudioContext', { value: undefined })
  })
  await load(page)
  for (const height of [680, 720, 740, 741, 760, 800, 844]) {
    await page.setViewportSize({ width: 393, height })
    await checkControls(page)
  }
  await page.setViewportSize({ width: 320, height: 568 })
  await action(page, 'mixer').tap()
  await action(page, 'audioTest').tap()
  assert.equal(await page.locator('.test-result').innerText(), words.audioUnavailable[0])
  await page.locator('dialog .play').tap()
  await action(page, 'start').tap()
  await pin(page, 0).tap()
  await action(page, 'pause').tap()
  assert.match(await page.locator('dialog').innerText(), /Browser speichert gerade nicht/)
  await action(page, 'new').tap()
  assert.equal(await page.locator('dialog').evaluate((el) => el.scrollWidth - el.clientWidth), 0)
  await action(page, 'restart').tap()
  assert.match(await page.locator('.meter').innerText(), /^0 \/ 6/)
  await page.close()
  const fallback = await quietPage(browser, { locale: 'en-US', viewport: { width: 568, height: 320 } })
  await fallback.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name === 'webgl2' ? null : context.call(this, name, ...args)
    }
  })
  await fallback.goto(url)
  await visible(fallback, '#loading button')
  assert.match(await fallback.locator('#loading [role=alert]').innerText(), /WebGL 2/)
  await fallback.locator('#loading .browser-help > summary').click()
  await fallback.getByText('Firefox · Desktop').click()
  await fallback.getByText(/Use recommended performance settings/).waitFor()
  await fallback.setViewportSize({ width: 320, height: 568 })
  await fallback.getByText('iPhone, iPad & Android').click()
  await fallback.getByText(/Phones and tablets/).waitFor()
  const blocked = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 568 } })
  await blocked.goto(url)
  await blocked.getByText(/JavaScript erlauben/).click()
  await blocked.locator('#script-help summary').filter({ hasText: 'Safari' }).first().click()
  await blocked.getByText(/Einstellungen → Apps → Safari/).waitFor()
  await blocked.close()
  await fallback.close()
  console.log('OK · disabled storage, unavailable audio, missing WebGL 2')
}

async function journey(engine, opts) {
  const name = engine.name()
  const browser = await engine.launch({
    headless: true,
    args: engine === chromium ? ['--enable-gpu', '--enable-unsafe-swiftshader'] : [],
  })
  try {
    if (master) {
      await books(browser, url, watch, opts.hasTouch)
      await steering(browser, url, watch, opts.hasTouch)
      if (engine === chromium) await steering(browser, url, watch, true)
    }
    if (!master && engine === chromium) {
      await controls(browser)
      await limited(browser)
    }
    if (!master) {
      await campaign(browser, url, watch, opts.hasTouch)
      await quietPause(browser, url, watch)
    }
    const page = await quietPage(browser, opts)
    watch(page)
    const tap = (target) => (opts.hasTouch ? target.tap() : target.click())
    const press = (id) => tap(action(page, id))
    if (master) await replayClassic(page)
    await load(page)
    await checkControls(page)
    if (master) await press('master')
    else {
      assert.equal(await action(page, 'master').count(), 0)
      await press('unlock')
      await visible(page, 'dialog[data-panel=unlock]')
      await page.keyboard.press('Escape')
    }
    assert.equal(await action(page, master ? 'master' : 'classic').getAttribute('aria-pressed'), 'true')
    await press('mixer')
    await visible(page, 'dialog .mixer')
    assert.deepEqual(
      await page.locator('dialog input').evaluateAll((sliders) => sliders.map((slider) => slider.value)),
      ['30', '30']
    )
    await page.locator('dialog .pane-actions .play').first()[opts.hasTouch ? 'tap' : 'click']()
    await press('log')
    await visible(page, '.ledger')
    assert.equal(await page.locator('.row:enabled').count(), 1)
    for (const i of [1, 2]) {
      await press('zone-' + i)
      await visible(page, '.blocked')
      assert.equal(await page.locator('.row').count(), 0)
    }
    await page.keyboard.press('Escape')
    await press('start')
    if (master) {
      await visible(page, 'dialog .welcome')
      assert.match(await page.locator('dialog').innerText(), /30/)
      await tap(page.locator('dialog .play'))
    }
    let total = 0
    const blocked = new Set()
    for (const [index, lvl] of levels.entries()) {
      const route = solution(lvl.pattern)
      await visible(page, '.meter')
      await checkControls(page)
      if (index % perDistrict === nightfall) {
        await press('mixer')
        await press('sound')
        assert.equal(await soundOn(page), false)
        await press('sound')
        assert.equal(await soundOn(page), true)
        await page.locator('dialog .pane-actions .play').first()[opts.hasTouch ? 'tap' : 'click']()
      }
      if (opts.hasTouch && index === 3) {
        await page.setViewportSize({ width: 667, height: 320 })
        await checkControls(page)
        await press('pause')
        await press('help')
        await page.locator('dialog .pane-actions button').last().tap()
        await page.locator('dialog .pane-actions .play').tap()
        await page.setViewportSize(opts.viewport)
        await checkControls(page)
      }
      for (const [j, to] of route.entries()) {
        const prefix = route.slice(0, j)
        const from = history(lvl.pattern, prefix).at(-1)
        if (index % perDistrict >= nightfall) await visible(page, '.lit.' + from.light)
        // Try each rule violation through the same hit-testing path as a real tap.
        for (const [k, edge] of lvl.pattern.edges.entries()) {
          if (from.mask & (1 << k) || !(edge.a === from.pin || edge.b === from.pin)) continue
          const reason =
            edge.wind && edge.b === from.pin ? 'wind' : edge.light !== from.light ? edge.light : null
          if (!reason || blocked.has(reason)) continue
          const wrong = pin(page, edge.a === from.pin ? edge.b : edge.a)
          assert.equal(await wrong.getAttribute('aria-disabled'), 'true')
          const at = await centre(wrong)
          if (opts.hasTouch) await page.touchscreen.tap(...at)
          else await page.mouse.click(...at)
          const labels = { wind: /wind/i, gold: /sternlicht|starlight/i, blue: /mondlicht|moonlight/i }
          assert.match(await page.locator('.prompt.danger').innerText(), labels[reason])
          await played(page, prefix)
          blocked.add(reason)
        }
        await tap(pin(page, to))
        if (index < perDistrict && lvl.pattern.hearts.includes(to)) {
          assert.match(await page.locator('.hearts.single').innerText(), /1 \/ 1/)
          assert.ok(await page.locator('.wish-note').isVisible())
        }
        total++
      }
      await visible(page, '.reward')
      await visible(page, '.reward-letter svg')
      assert.match(await page.locator('.result').innerText(), /1000/)
      assert.equal((await saved(page)).index, index)
      await played(page, route)
      await checkControls(page)
      assert.equal((await saved(page)).solved, index + 1)
      assert.equal((await saved(page)).records[index][0].route.length, route.length)
      if (index < perDistrict) {
        const lang = (await page.locator('html').getAttribute('lang')) === 'de' ? 0 : 1
        await press('letter-' + index)
        await visible(page, 'dialog .town-wish')
        const note = await page.locator('.town-wish').innerText()
        assert.ok(note.includes(wishes(index, lang)[0].text))
        assert.equal(await page.locator('.kept-wishes .found').count(), index)
        await tap(page.locator('.town-wish .control'))
      }
      if (index + 1 < levels.length) {
        if ((index + 1) % perDistrict === 0) {
          await press('postcard')
          await visible(page, '.postcard')
          const [image] = await Promise.all([page.waitForEvent('download'), press('photo')])
          assert.equal(
            image.suggestedFilename(),
            'Einmal-Licht-an-Koeln-' + districts[Math.floor(index / perDistrict)] + '.png'
          )
          assert.ok((await readFile(await image.path())).length > 30000)
          await press('closeView')
        }
        await press('next')
        if ((index + 1) % perDistrict === 0) {
          await visible(page, 'dialog .welcome')
          await tap(page.locator('dialog .play'))
          assert.equal((await saved(page)).index, index + 1)
        }
      }
    }
    assert.deepEqual(blocked, new Set(['gold', 'blue', 'wind']))
    if (!master) await visible(page, '[data-action=expert]')
    await press('postcard')
    await visible(page, '.postcard')
    await page.mouse.move(160, 206)
    await page.mouse.down()
    await page.mouse.move(310, 233, { steps: 6 })
    await page.mouse.up()
    await page.mouse.wheel(0, -90)
    await page.keyboard.press('ArrowLeft')
    if (opts.hasTouch) await page.touchscreen.tap(188, 243)
    else await page.mouse.click(582, 322)
    const [download] = await Promise.all([page.waitForEvent('download'), press('photo')])
    assert.equal(download.suggestedFilename(), 'Einmal-Licht-an-Koeln-Rheinauhafen.png')
    const image = await readFile(await download.path())
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.ok(image.length > 30000, 'Snapshot unexpectedly empty')
    assert.equal(image.readUInt32BE(16), opts.viewport.width)
    assert.equal(image.readUInt32BE(20), opts.viewport.height)
    await press('closeView')
    await visible(page, '.final')
    await press('log')
    await visible(page, '.ledger')
    assert.equal(await page.locator('.mastered').count(), districts.length)
    for (let i = 0; i < districts.length; i++) {
      await press('zone-' + i)
      assert.equal(await page.locator('.row.shortest').count(), perDistrict)
      await press('view-' + i)
      await visible(page, '.postcard')
      await press('closeView')
      assert.equal((await saved(page)).solved, levels.length)
    }
    await page.reload()
    await visible(page, '[data-action=master]')
    if (master) {
      await visible(page, '[data-action=master][aria-pressed=true]')
      const complete = await saved(page)
      await press('classic')
      await press('start')
      await tap(pin(page, solution(classicLevels[0].pattern)[0]))
      await press('pause')
      await press('home')
      await press('master')
      assert.deepEqual(await saved(page), complete)
    }
    await press('start')
    await visible(page, '.postcard')
    console.log(
      'OK ·',
      name,
      opts.locale,
      opts.viewport,
      total,
      'stitches, orbit, PNG',
      image.length,
      'bytes, resume'
    )
  } finally {
    await browser.close()
  }
}

try {
  await journey(chromium, {
    viewport: { width: 1280, height: 800 },
    locale: 'de-DE',
    reducedMotion: 'no-preference',
    hasTouch: false,
  })
  await journey(webkit, {
    viewport: { width: 390, height: 844 },
    locale: 'en-US',
    reducedMotion: 'reduce',
    hasTouch: true,
  })
  assert.deepEqual(failures, [])
} finally {
  if (failures.length) console.error(failures)
  if (local) await local.close()
}
