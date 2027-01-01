import { quietPage } from './quiet-page.mjs'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { levels } from '../src/game/levels.ts'
import { solution, history } from '../src/game/stitch.ts'
import { legacyKey, previousKey, preferenceKey, saveKey } from '../src/game/session.ts'

// Start with the only data a player of the ten-pattern release would have.
// All actions after the upgrade go through the public buttons.
export async function campaign(browser, url, monitor, hasTouch) {
  const page = await quietPage(browser, {
    locale: 'de-DE',
    viewport: hasTouch ? { width: 360, height: 720 } : { width: 1140, height: 736 },
    reducedMotion: 'reduce',
    hasTouch,
  })
  monitor(page)
  const first = (s) => page.locator(s).first()
  const activate = (el) => (hasTouch ? el.tap() : el.click())
  const pin = (i) => first('[data-pin="' + i + '"]')
  const click = (name) => activate(first('[data-action="' + name + '"]'))
  const modal = () => activate(first('dialog .play'))
  const close = () => page.keyboard.press('Escape')
  const saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), saveKey)
  const step = async (to) => activate(pin(to))
  const fly = async (route) => {
    for (const t of route) await step(t)
  }
  const reload = async () => {
    await page.reload()
    await click('start')
  }
  const reward = () => first('.reward').waitFor()
  const block = async (to, text) => {
    const el = pin(to)
    assert.equal(await el.getAttribute('aria-disabled'), 'true')
    const rect = await el.boundingBox(),
      x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2
    if (hasTouch) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    assert.match(await first('.prompt').innerText(), text)
  }
  await page.goto(url)
  const data = { index: 9, route: solution(levels[9].pattern), hints: 12, undone: 81 }
  await page.evaluate(
    ([key, raw, preference]) => {
      localStorage.setItem(key, JSON.stringify(raw))
      localStorage.setItem(
        preference,
        JSON.stringify({ mixVersion: 1, sound: false, music: 18, effects: 44 })
      )
    },
    [legacyKey, data, preferenceKey]
  )
  await page.reload()
  await click('mixer')
  assert.deepEqual(
    await page.locator('dialog input').evaluateAll((sliders) => sliders.map((el) => el.valueAsNumber)),
    [18, 44]
  )
  await modal()
  await click('log')
  assert.equal(await page.locator('.row:enabled').count(), 10)
  assert.equal(await page.locator('.row.shortest').count(), 0)
  await click('zone-1')
  assert.equal(await page.locator('.row:enabled').count(), 1)
  await click('zone-2')
  await first('.blocked').waitFor()
  await close()
  await click('start')
  await first('.welcome').waitFor()
  assert.equal((await saved()).solved, 10)
  assert.equal((await saved()).index, 10)
  assert.deepEqual((await saved()).records, {})
  assert.deepEqual((await saved()).spent, [3, 0, 0])
  assert.match(await first('.welcome').innerText(), /Wünsche/)
  assert.match(await first('.welcome').innerText(), /200/)
  await modal()
  await block(5, /Brief kommt zuletzt/)
  // A complete alternative. It takes hearts 1, 3, 2 and revisits both hubs.
  const alternate = [0, 3, 6, 4, 8, 1, 2, 4, 7, 5]
  assert.equal(await pin(0).innerText(), '1')
  await step(0)
  assert.match(await first('.prompt').innerText(), /Mia/)
  await step(3)
  await block(0, /Knopf ist schon/)
  await fly(alternate.slice(2, 4))
  await reload()
  assert.deepEqual((await saved()).route, alternate.slice(0, 4))
  await click('pause')
  await click('log')
  await click('zone-0')
  await click('view-0')
  await first('.postcard').waitFor()
  await click('closeView')
  await click('rank-7')
  await first('.ranking').waitFor()
  await click('retry-7')
  await step(solution(levels[7].pattern)[0])
  const old = await saved()
  assert.deepEqual(old.drafts[10].route, alternate.slice(0, 4))
  await click('pause')
  await click('log')
  await click('zone-1')
  await click('choose-10')
  const back = await saved()
  assert.equal(back.solved, 10)
  assert.deepEqual(back.route, alternate.slice(0, 4))
  assert.deepEqual(back.drafts[7].route, old.route)
  await fly(alternate.slice(4, 7))
  assert.match(await first('.hearts').innerText(), /3 \/ 3/)
  assert.match(await first('.meter').innerText(), /7 \/ 10/)
  await block(5, /Brief kommt zuletzt/)
  assert.equal((await saved()).solved, 10)
  await fly(alternate.slice(7, 9))
  assert.equal(await pin(5).getAttribute('aria-disabled'), 'false')
  await step(5)
  await reward()
  assert.match(await first('.result').innerText(), /800 Punkte/)
  await click('letter-10')
  await first('.letter').waitFor()
  assert.equal(await page.locator('.letter li').count(), 3)
  assert.match(await first('.letter').innerText(), /Oma Kakao/)
  await close()
  await click('again')
  const perfect = solution(levels[10].pattern)
  await step(perfect[0])
  await click('undo')
  await fly(perfect)
  await reward()
  assert.match(await first('.result').innerText(), /990 Punkte/)
  await click('again')
  await fly(perfect)
  await reward()
  assert.match(await first('.result').innerText(), /Perfekt!/)
  await click('rank-10')
  const scores = await page.locator('tbody tr td:first-of-type').allInnerTexts()
  assert.deepEqual(scores.map(Number), [1000, 990, 800])
  await activate(first('dialog [data-action=letter-10]'))
  await first('.letter').waitFor()
  await close()
  await first('.ranking').waitFor()
  await close()
  await click('next')
  const route = solution(levels[11].pattern)
  for (let i = 0; i < 3; i++) {
    await click('hint')
    if (i === 2) await reload()
    assert.equal((await saved()).spent[1], i + 1)
    await page.keyboard.press('h')
    assert.equal((await saved()).spent[1], i + 1)
    const here = history(levels[11].pattern, route.slice(0, i)).at(-1)
    assert.equal(
      await page.evaluate(() => Number(document.activeElement.dataset.pin)),
      solution(levels[11].pattern, here)[0]
    )
    await step(route[i])
  }
  const hint = first('[data-action=hint]')
  assert.equal(await hint.isDisabled(), true)
  page.once('dialog', (dialog) => dialog.accept())
  await click('reset')
  assert.equal((await saved()).hints, 3)
  assert.equal((await saved()).undone, 3)
  assert.equal(await hint.isDisabled(), true)
  assert.deepEqual((await saved()).route, [])
  await reload()
  assert.equal(await hint.isDisabled(), true)
  await page.keyboard.press('h')
  assert.match(await first('.prompt').innerText(), /Keine Tipps/)
  await fly(route)
  await reward()
  await click('next')
  assert.equal(await hint.isDisabled(), true)
  assert.equal((await saved()).solved, 12)
  await click('pause')
  await click('log')
  await click('zone-0')
  await click('rank-7')
  await click('choose-7')
  assert.deepEqual((await saved()).route, old.route)
  await page.setViewportSize({ width: 568, height: 320 })
  await click('pause')
  await click('log')
  await click('rank-7')
  for (const name of ['log', 'pause', null]) {
    await close()
    if (name) await first('dialog[open][data-panel=' + name + ']').waitFor()
    else await first('dialog').waitFor({ state: 'hidden' })
  }
  await step(solution(levels[7].pattern)[1])
  assert.equal((await saved()).route.length, 2)
  await page.setViewportSize({ width: 320, height: 568 })
  await click('pause')
  await click('preferences')
  await click('backup')
  const download = page.waitForEvent('download')
  await activate(first('dialog [data-export]'))
  const recorded = await download
  assert.match(recorded.suggestedFilename(), /Flugbuch-12\.json$/)
  const buffer = await readFile(await recorded.path())
  const expected = await saved()
  const upload = (data) =>
    first('dialog input').setInputFiles({
      name: 'Flugbuch.json',
      mimeType: 'application/json',
      buffer: data,
    })
  for (const bad of [Buffer.from('oops'), Buffer.alloc(65537)]) {
    await upload(bad)
    await first('dialog [role=status]').waitFor()
    assert.match(await first('dialog [role=status]').innerText(), /kein gültiges/)
    assert.equal(await first('dialog [data-load]').isVisible(), false)
    assert.deepEqual(await saved(), expected)
  }
  // An import into a fresh browser starts with a preview and allows cancelling.
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await click('story-skip')
  for (const accept of [false, true]) {
    await click('settings')
    await click('backup')
    await upload(buffer)
    await first('dialog [data-load]').waitFor()
    assert.equal(await saved(), null)
    if (accept) await activate(first('dialog [data-load]'))
    else {
      await close()
      await close()
      assert.equal(await saved(), null)
    }
  }
  assert.deepEqual(await saved(), expected)
  await close()
  await reload()
  assert.deepEqual(await saved(), expected)

  // Visiting a newly earned postcard during the last stitch animation
  // must return to the reward, never to a board with no legal moves.
  const path = solution(levels[9].pattern)
  await page.evaluate(
    ([legacy, prefs, route]) => {
      localStorage.clear()
      localStorage.setItem(legacy, JSON.stringify({ index: 9, route }))
      localStorage.setItem(prefs, JSON.stringify({ sound: false, reduce: false }))
    },
    [legacyKey, preferenceKey, path.slice(0, -1)]
  )
  await reload()
  await step(path.at(-1))
  await click('pause')
  await click('log')
  await click('view-0')
  await click('closeView')
  await close()
  await close()
  await reward()
  await click('next')
  await first('.welcome').waitFor()

  // Simulate arriving from the previous release partway through Venloer
  // Straße. Never transfer a coincidentally legal prefix of a retired board.
  const legacyFlight = {
    version: 2,
    index: 10,
    solved: 10,
    hints: 1,
    undone: 0,
    advice: false,
    spent: [2, 1, 0],
    drafts: {},
    route: [0, 3],
    records: { 0: [{ route: solution(levels[0].pattern), hints: 1, undone: 0 }] },
  }
  await page.evaluate(
    ([key, flight]) => {
      localStorage.clear()
      localStorage.setItem(key, JSON.stringify(flight))
    },
    [previousKey, legacyFlight]
  )
  await reload()
  await first('.welcome').waitFor()
  const fresh = await saved()
  assert.equal(fresh.version, 3)
  assert.deepEqual(fresh.spent, [2, 0, 0])
  assert.deepEqual(fresh.route, [])
  assert.deepEqual(fresh.records, legacyFlight.records)
  assert.deepEqual(
    await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), previousKey),
    legacyFlight
  )
  await modal()
  await fly([0, 3, 6, 4, 7])
  await block(5, /Zu früh am Brief/)
  await reload()
  assert.equal(await first('.welcome').count(), 0)
  assert.deepEqual((await saved()).route, [0, 3, 6, 4, 7])
  await block(5, /Zu früh am Brief/)
  assert.equal((await saved()).solved, 10)
  await click('hint')
  assert.equal((await saved()).spent[1], 1)
  await click('hint')
  assert.deepEqual((await saved()).route, [0, 3, 6, 4])
  assert.equal((await saved()).spent[1], 1)
  await page.close()
  console.log('OK · nested Escape, small layouts, transfer, bad files, import confirmation and reload')
  console.log(
    'OK · legacy completion, locked districts, drafts, revisits, hints, letter and 1000/990/800 podium'
  )
}

// Observe the complete mix just before the silent test output. A gain of 0.096 with an
// actively scheduling score is distinct from a fading, paused note.
export async function quietPause(browser, url, monitor) {
  const page = await quietPage(
    browser,
    { locale: 'de-DE', viewport: { width: 1024, height: 690 } },
    { measure: true }
  )
  monitor(page)
  await page.addInitScript(() => {
    const ramp = AudioParam.prototype.setTargetAtTime
    const seen = (window.soundCheck = { targets: [], notes: 0 })
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      seen.notes++
      return start.apply(this, args)
    }
    AudioParam.prototype.setTargetAtTime = function (value, ...args) {
      if (seen.targets.length < 512) seen.targets.push(value)
      return ramp.call(this, value, ...args)
    }
  })
  const click = (s) =>
    page
      .locator('[data-action="' + s + '"]')
      .first()
      .click()
  const read = () => page.evaluate(() => ({ ...window.soundCheck, peak: sample.peak }))
  const reset = () =>
    page.evaluate(() => {
      sample.peak = 0
      soundCheck.notes = 0
      soundCheck.targets = []
    })
  await page.goto(url)
  await page.waitForTimeout(720)
  const waited = (await read()).peak === 0
  await click('story-skip')
  assert.equal(await page.locator('[data-action="listen"]').count(), 0)
  await page.waitForTimeout(1000)
  assert.ok(await page.locator('.cover').isVisible())
  const title = await read()
  assert.ok(
    title.notes > 0 && title.peak > 0.001 && title.peak < 0.25,
    'Expected music on the title screen'
  )
  console.log(
    'OK · audible title before flight, ' +
      (waited ? 'after gesture' : 'automatic') +
      ', peak ' +
      title.peak.toFixed(4)
  )
  await reset()
  await click('start')
  await page.waitForTimeout(1010)
  assert.ok((await read()).peak > 0.001)
  await reset()
  await click('pause')
  assert.ok((await read()).targets.some((n) => Math.abs(n - 0.096) < 0.00001))
  await page.waitForTimeout(1650)
  await reset()
  await page.waitForTimeout(2180)
  const quiet = await read()
  assert.ok(quiet.notes >= 3)
  assert.ok(quiet.peak > 0.00005 && quiet.peak < 0.13)
  await reset()
  await page.keyboard.press('Escape')
  assert.ok((await read()).targets.some((n) => Math.abs(n - 0.3) < 0.00001))
  await page.keyboard.press('m')
  await click('pause')
  await page.waitForTimeout(500)
  await reset()
  await page.waitForTimeout(903)
  assert.ok((await read()).peak < 0.0005)
  await page.keyboard.press('Escape')
  await page.keyboard.press('m')
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(412)
  await reset()
  await page.waitForTimeout(860)
  assert.ok((await read()).peak > 0.0005)
  assert.equal(await page.evaluate(() => sample.outputPeak), 0)
  await page.close()
  console.log('OK · active music in pause, gain 30% → 9.6% → 30%, mute, hidden tab')
}
