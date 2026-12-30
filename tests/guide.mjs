// Browse every postcard through the real flight log. This also runs against
// the offline build where a missing asset would otherwise be easy to overlook.
import { quietPage } from './quiet-page.mjs'
import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { Journey, pack, empty, saveKey, masterKey } from '../src/game/session.ts'
import { solution } from '../src/game/stitch.ts'
import { levels, districts, perDistrict } from '../src/game/levels.ts'
import { places, portraits } from '../src/game/places.ts'

const server = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
const url = process.env.TEST_URL ?? server.resolvedUrls.local[0]
const failures = []
const j = new Journey()
do {
  for (const pin of solution(j.pattern)) assert.ok(j.move(pin))
} while (j.next())

async function run(engine) {
  const language = engine === chromium ? 0 : 1
  const browser = await engine.launch({
    headless: true,
    args: engine === chromium ? ['--enable-gpu', '--enable-unsafe-swiftshader'] : [],
  })
  const page = await quietPage(browser, {
    viewport: { width: 1180, height: 755 },
    locale: language ? 'en-GB' : 'de-DE',
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4500)
  page.on('pageerror', (err) => failures.push(err.message))
  page.on('requestfailed', (r) => failures.push(r.url().slice(0, 120)))
  const on = (a) => page.locator('[data-action="' + a + '"]').first()
  const modal = page.locator('dialog')
  const go = (a) =>
    modal
      .locator('[data-action="' + a + '"]')
      .first()
      .click()
  const esc = () => page.keyboard.press('Escape')
  const bubble = page.getByRole('tooltip')
  async function hover(target, label) {
    await target.hover()
    await bubble.waitFor()
    assert.match(await bubble.innerText(), label)
    assert.equal(await target.getAttribute('aria-describedby'), 'flight-tip')
    const box = await bubble.boundingBox()
    const { width, height } = page.viewportSize()
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 })
    assert.ok(await bubble.isVisible(), 'The pointer can reach the tooltip')
    await esc()
    assert.equal(await bubble.isVisible(), false)
    assert.equal(await target.getAttribute('aria-describedby'), null)
  }
  try {
    await page.goto(url)
    await page.locator('.overture').click()
    await go('story-skip')
    await page.evaluate(() => document.fonts.ready)
    await on('help').click()
    await go('guide-about')
    const links = modal.locator('.about .creator a')
    assert.deepEqual(await links.evaluateAll((items) => items.map((a) => a.href)), [
      'https://www.mrbubbles-src.dev/',
      'https://github.com/mrbubbles-src',
    ])
    await esc()
    await hover(on('mixer'), /30 %/)
    await hover(on('settings'), /Deutsch \/ English/)
    await on('start').click()
    await hover(on('hint'), /50/)
    assert.equal(await modal.isVisible(), false)
    await esc()
    await go('preferences')
    await go('backup')
    await modal.locator('input').setInputFiles({
      name: 'empty.json',
      mimeType: 'application/json',
      buffer: Buffer.from(pack(empty(true))),
    })
    await modal.locator('[role=status]:visible').waitFor()
    assert.equal(await modal.locator('[data-load]').isVisible(), false)
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), masterKey), null)
    await esc()
    await esc()
    await go('home')
    await page.evaluate(([k, s]) => localStorage.setItem(k, JSON.stringify(s)), [saveKey, j.save])
    await page.reload()
    await page.locator('.overture').click()
    await on('log').click()
    await hover(modal.locator('.totals > span').last(), /1,?000/)
    assert.equal(await modal.getAttribute('data-panel'), 'log')
    console.log('OK ·', engine.name(), 'pointer tooltip dismissal, hover and empty backup protection')
    for (const [width, height] of [
      [320, 568],
      [667, 375],
      [1180, 755],
    ]) {
      const images = new Set()
      await page.setViewportSize({ width, height })
      for (const area of districts.keys()) {
        await go('zone-' + area)
        await go('album-' + area)
        assert.equal(await modal.locator('.contents > p').innerText(), portraits[area][language])
        assert.equal(await modal.locator('.gallery button').count(), perDistrict)
        await go('place-' + area * perDistrict)
        for (let i = 0; i < perDistrict; i++) {
          const n = area * perDistrict + i
          const p = places[n]
          const title = modal.locator('h2')
          assert.equal(await title.innerText(), levels[n].name[language])
          assert.equal(await modal.locator('.fact p').innerText(), p.text[language])
          assert.equal(await modal.locator('.fact a').getAttribute('href'), p.url)
          assert.equal(await modal.locator('.page-before').isDisabled(), i === 0)
          assert.equal(await modal.locator('.page-after').isDisabled(), i === perDistrict - 1)
          const { source, size } = await modal.locator('figure img').evaluate(async (img) => {
            await img.decode()
            return { source: img.currentSrc, size: [img.naturalWidth, img.naturalHeight] }
          })
          images.add(source)
          assert.deepEqual(size, [540, 324])
          if (url.startsWith('file:')) assert.match(source.slice(0, 30), /^data:image\/webp/)
          assert.ok(
            await modal.evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
            'Horizontal overflow at ' + n + ' width ' + width
          )
          if (i < perDistrict - 1) await page.keyboard.press('ArrowRight')
        }
        await go('album-' + area)
        await esc()
      }
      assert.equal(images.size, levels.length)
      console.log(
        'OK ·',
        engine.name(),
        width + '×' + height,
        images.size,
        'illustrated cards and all district portraits'
      )
    }
    assert.deepEqual(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), saveKey), j.save)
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
