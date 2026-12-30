import { quietPage } from './quiet-page.mjs'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { levels, masterLevels } from '../src/game/levels.ts'
import { Journey, masterKey, restart, saveKey, unpack } from '../src/game/session.ts'
import { solution } from '../src/game/stitch.ts'

// A returning player can replay Classic from the first pattern without
// locking Expert. Create actual records, never an unlock-only test switch.
export async function replayClassic(page) {
  const prior = new Journey()
  do {
    for (const to of solution(prior.pattern)) assert.ok(prior.move(to))
  } while (prior.next())
  assert.equal(prior.save.solved, levels.length)
  await page.addInitScript(
    ([key, book]) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(book))
    },
    [saveKey, restart(prior.save)]
  )
}

// Start a real Classic attempt, then change modes, restart and restore a
// downloaded Expert log while viewing Classic. Neither book may clobber the other.
export async function books(browser, url, monitor, hasTouch) {
  const page = await quietPage(browser, {
    locale: 'de-DE',
    viewport: hasTouch ? { width: 320, height: 568 } : { width: 1032, height: 708 },
    reducedMotion: 'reduce',
    hasTouch,
  })
  monitor(page)
  const activate = (q) => (hasTouch ? page.locator(q).first().tap() : page.locator(q).first().click())
  const press = (action) => activate('[data-action="' + action + '"]')
  const goHome = async () => {
    await press('pause')
    await press('home')
  }
  const stored = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  const route = async (level) => {
    for (const n of solution(level.pattern).slice(0, 2)) await activate('[data-pin="' + n + '"]')
    await press('hint')
    await goHome()
  }
  try {
    await replayClassic(page)
    await page.goto(url)
    await press('start')
    await route(levels[0])
    const classic = await stored(saveKey)
    assert.equal(classic.hints, 1)
    assert.equal(await stored(masterKey), null)
    await press('master')
    await press('start')
    await activate('dialog .play')
    await route(masterLevels[0])
    const expert = await stored(masterKey)
    assert.equal(expert.hints, 1)
    assert.equal(expert.route.length, 2)
    assert.deepEqual(await stored(saveKey), classic)
    await page.reload()
    await page.locator('[data-action=master][aria-pressed=true]').waitFor()
    await press('settings')
    await press('backup')
    await activate('[data-log="classic"]')
    assert.match(await page.locator('dialog .stop').innerText(), /Fischmarkt · 2\/6\sStiche/)
    const [classicFile] = await Promise.all([
      page.waitForEvent('download'),
      activate('dialog [data-export]'),
    ])
    assert.deepEqual(unpack(await readFile(await classicFile.path(), 'utf8')), classic)
    assert.equal(await page.locator('#game').getAttribute('data-mode'), 'master')
    await activate('[data-log="master"]')
    assert.match(await page.locator('dialog .stop').innerText(), /Fischmarkt · 2\/12\sStiche/)
    const [download] = await Promise.all([page.waitForEvent('download'), activate('dialog [data-export]')])
    assert.equal(download.suggestedFilename(), 'Koeln-Meisterflug-0.json')
    const buffer = await readFile(await download.path())
    assert.deepEqual(unpack(buffer.toString()), expert)
    await page.reload()
    await press('start')
    await press('pause')
    await press('new')
    await press('restart')
    await activate('dialog .play')
    assert.deepEqual((await stored(masterKey)).route, [])
    await goHome()
    await press('classic')
    await press('start')
    assert.deepEqual(await stored(saveKey), classic)
    await press('pause')
    await press('preferences')
    await press('backup')
    await page
      .locator('dialog input')
      .setInputFiles({ name: 'Meisterflug.json', mimeType: 'application/json', buffer })
    await page.locator('dialog [data-load]').waitFor()
    for (const q of ['dialog .origin', 'dialog .stop'])
      assert.match(await page.locator(q).innerText(), /Meisterflug/)
    assert.match(await page.locator('dialog .stop').innerText(), /Fischmarkt · 0\/12\sStiche/)
    assert.match(await page.locator('dialog .origin').innerText(), /Fischmarkt · 2\/12\sStiche/)
    assert.equal(await page.locator('dialog').evaluate((el) => el.scrollWidth - el.clientWidth), 0)
    await activate('dialog [data-load]')
    await page.locator('.ledger').waitFor()
    assert.equal(await page.locator('#game').getAttribute('data-mode'), 'master')
    assert.deepEqual(await stored(masterKey), expert)
    assert.deepEqual(await stored(saveKey), classic)
    await page.reload()
    await press('start')
    assert.match(await page.locator('.meter').innerText(), /^2 \/ 12/)
    await goHome()
    await press('classic')
    await press('start')
    assert.match(await page.locator('.meter').innerText(), /^2 \/ 6/)
    assert.deepEqual(await stored(masterKey), expert)
    console.log('OK · independent drafts, hints, restart, backup and cross-mode import')
  } finally {
    await page.close()
  }
}
