// Two complete, interleaved journeys with the keyboard alone.
// Only inspect the rendered board and the two public, persisted flight logs.
import { quietPage } from './quiet-page.mjs'
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { levels, masterLevels, perDistrict, districts } from '../src/game/levels.ts'
import { saveKey, masterKey, modeKey } from '../src/game/session.ts'
import { solution } from '../src/game/stitch.ts'

const server = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = process.env.TEST_URL ?? server.resolvedUrls.local[0]
const failures = []

async function run(engine) {
  const browser = await engine.launch({
    headless: true,
    args: engine === chromium ? ['--enable-gpu', '--enable-unsafe-swiftshader'] : [],
  })
  const page = await quietPage(browser, {
    viewport: { width: 1180, height: 765 },
    locale: engine === chromium ? 'de-DE' : 'en-GB',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(5800)
  page.on('pageerror', (err) => failures.push(err.message))
  const key = (name) => page.keyboard.press(name)
  const wait = (selector) => page.locator(selector).first().waitFor({ state: 'visible' })
  const visible = (selector) => page.locator(selector).first().isVisible()
  const match = (selector) => page.evaluate((q) => document.activeElement?.matches(q), selector)
  const data = (master) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), master ? masterKey : saveKey)
  const stepTo = async (target, back = false) => {
    for (let i = 0; i < 32; i++) {
      if (await match(target)) return
      await key(back ? 'Shift+Tab' : 'Tab')
    }
    const last = await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 250))
    assert.fail('Tab could not reach ' + target + ' · last ' + last)
  }
  const press = async (action, within = '') => {
    const target = within + '[data-action="' + action + '"]'
    await stepTo(target)
    await key('Enter')
  }
  const home = async () => {
    await key('Escape')
    await wait('dialog[data-panel=pause]')
    assert.ok(await match('.pane-actions .play'))
    await key('Tab')
    assert.ok(await match('[data-action=home]'))
    await key('Enter')
    await wait('.launch')
  }
  const intro = async () => {
    await wait('dialog[data-panel=welcome]')
    assert.ok(await match('dialog .play'))
    await key('Enter')
  }
  const openMaster = async () => {
    await press('expert')
    await intro()
    assert.equal(await page.locator('#game').getAttribute('data-mode'), 'master')
  }
  async function fly(pin, space = false) {
    const target = `[data-pin="${pin}"]`
    const direction = await page.evaluate((n) => {
      const from = document.querySelector('[data-pin][aria-current=step]').getBoundingClientRect()
      const to = document.querySelector('[data-pin="' + n + '"]').getBoundingClientRect()
      const x = to.x - from.x,
        y = to.y - from.y
      return 'Arrow' + (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'Right' : 'Left') : y > 0 ? 'Down' : 'Up')
    }, pin)
    for (let i = 0; i < 8; i++) {
      await key(direction)
      if (await match(target)) {
        assert.ok(await match(':focus-visible'))
        await key(space ? 'Space' : 'Enter')
        return
      }
    }
    assert.fail('Directional navigation could not reach button ' + pin)
  }
  try {
    await page.goto(url)
    await wait('.overture')
    await key('Enter')
    await wait('.cinema')
    await key('Escape')
    await page.evaluate((k) => localStorage.setItem(k, JSON.stringify('master')), modeKey)
    await page.reload()
    await wait('.overture')
    await key('Space')
    await wait('.launch')
    assert.equal(await page.locator('#game').getAttribute('data-mode'), 'classic')
    assert.equal(await page.locator('[title]').count(), 0)
    await stepTo('[data-action=settings]')
    await wait('[role=tooltip]')
    assert.ok(await match('[aria-describedby=flight-tip]'))
    await key('Escape')
    assert.equal(await visible('[role=tooltip]'), false)
    assert.ok(await match('[data-action=settings]'))
    await key('Enter')
    await wait('[data-panel=settings]')
    await press('lang-en', 'dialog ')
    assert.equal(await page.locator('html').getAttribute('lang'), 'en')
    assert.ok(await match('[data-action=lang-en]'))
    await press('shortcuts', 'dialog ')
    await press('controls', 'dialog ')
    await wait('.key-table')
    assert.deepEqual(await page.locator('.key-table .either kbd').allTextContents(), ['Enter', 'Space'])
    await key('Escape')
    assert.ok(await match('.open-controls'))
    await key('Escape')
    assert.ok(await match('[data-action=settings]'))
    await press('unlock')
    await wait('dialog[data-panel=unlock]')
    assert.match(await page.locator('.unlock-circle').innerText(), /0 \/ 10/)
    await key('Escape')
    await press('start')
    await key('h')
    await key('p')
    assert.equal((await data(false)).hints, 0)
    assert.equal(await visible('dialog'), false)
    await press('settings')
    await press('shortcuts', 'dialog ')
    if (engine === chromium) await press('lang-de', 'dialog ')
    await key('Escape')
    await key('p')
    assert.equal(await visible('dialog'), false)
    assert.equal(await page.locator('.flight-strip').count(), 0)
    await key('?')
    await wait('.key-table')
    await key('ArrowRight')
    await wait('.rules')
    await key('ArrowRight')
    await wait('.about')
    await key('Escape')
    console.log('OK ·', engine.name(), 'keyboard menus, tooltips, shortcuts and fresh lock')
    let stitches = 0
    for (const area of districts.keys()) {
      for (const master of [false, true]) {
        const list = master ? masterLevels : levels
        if (master) await openMaster()
        else if (area > 0) await intro()
        for (let i = area * perDistrict; i < (area + 1) * perDistrict; i++) {
          await wait('#targets .target')
          assert.equal((await data(master)).index, i)
          const route = solution(list[i].pattern)
          for (const [n, pin] of route.entries()) {
            if (n === 1 && i === 0) {
              await stepTo(`[data-pin="${pin}"]`)
              await key('Space')
            } else await fly(pin, n % 2 === 0)
            if (n === 0 && i === 10 && !master) {
              const partial = await data(master)
              await home()
              await page.reload()
              await wait('.overture')
              await key('Escape')
              await wait('.launch')
              await press('master')
              await press('start')
              await wait('dialog[data-panel=unlock]')
              await press('toClassic', 'dialog ')
              assert.deepEqual(await data(master), partial)
            }
            stitches++
          }
          try {
            await wait('.reward')
          } catch (error) {
            const book = await data(master)
            console.error('Reward missing', engine.name(), { master, level: i + 1, route, saved: book.route, failures })
            throw error
          }
          assert.match(await page.locator('.result').innerText(), /1000/)
          const book = await data(master)
          assert.deepEqual(book.route, route)
          assert.equal(book.solved, i + 1)
          if (i % perDistrict !== perDistrict - 1) await key('Enter')
        }
        await press('album-' + area, '.reward ')
        await wait('.gallery')
        assert.equal(await page.locator('.gallery button').count(), perDistrict)
        await press('place-' + area * perDistrict, 'dialog ')
        await wait('.field-note')
        await key('ArrowRight')
        assert.equal(
          await page.locator('dialog h2').innerText(),
          list[area * perDistrict + 1].name[engine === chromium ? 0 : 1]
        )
        await key('ArrowLeft')
        await key('Escape')
        if (master && area < 2) {
          assert.equal(await visible('[data-action=next]'), false)
          await wait('.reward [data-action=toClassic]')
          await home()
          await press('log')
          await press('zone-' + (area + 1), 'dialog ')
          await wait('dialog .blocked [data-action=toClassic]')
          assert.deepEqual(await page.locator('.expert-goals li strong').allTextContents(), [
            '0 / 10',
            '10 / 10',
          ])
          assert.equal(await page.locator('.row:enabled').count(), 0)
          await key('Escape')
          await press('start')
          await wait('dialog[data-panel=unlock]')
          await press('toClassic', 'dialog ')
        }
        console.log(
          'OK ·',
          engine.name(),
          districts[area],
          master ? 'Expert' : 'Classic',
          stitches,
          'stitches'
        )
      }
    }
    await press('postcard', '.reward ')
    await wait('.postcard')
    for (const code of ['ArrowRight', 'ArrowUp', '+', '-', 'Space', 'Escape']) await key(code)
    await wait('.reward')
    assert.equal(stitches, 1126)
    assert.equal((await data(true)).solved, 30)
    assert.equal((await data(false)).solved, 30)
  } finally {
    await browser.close()
  }
}
try {
  await run(chromium)
  await run(webkit)
  assert.deepEqual(failures, [])
} finally {
  await server?.close()
}
