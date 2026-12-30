// Optional exhaustive pass over the standalone file after npm run portable.
// browser.mjs exercises real pointer/touch/keyboard input. Here we activate
// each DOM button directly to check every full route, its letter and score.
import { quietPage } from './quiet-page.mjs'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, webkit } from 'playwright'
import { levels as classicLevels, masterLevels, perDistrict } from '../src/game/levels.ts'
import {
  previousKey,
  saveKey as classicKey,
  preferenceKey,
  masterKey,
  modeKey,
  Journey,
  empty,
} from '../src/game/session.ts'
import { replayClassic } from './modes.mjs'
import { solution } from '../src/game/stitch.ts'
const master = process.argv.includes('--master')
const levels = master ? masterLevels : classicLevels
const saveKey = master ? masterKey : classicKey
function expertStart() {
  const journey = new Journey(empty(true))
  for (let i = 0; i < perDistrict; i++) {
    for (const to of solution(journey.pattern)) assert.ok(journey.move(to))
    assert.ok(journey.next())
  }
  return journey.save
}
const url = pathToFileURL(
  resolve(
    process.argv.slice(2).find((name) => !name.startsWith('--')) ?? 'portable/Einmal-Licht-an-Koeln.html'
  )
).href

// Enumerate edge permutations independently of the game's solver. Only
// direction and light constrain the next edge. The final leaf must be mail.
function routes(pattern) {
  const paths = []
  function visit(pin, light, edges, path) {
    if (!edges.length) {
      assert.equal(pin, pattern.post.letter)
      paths.push(path)
      return
    }
    for (const edge of edges) {
      if (edge.light && edge.light !== light) continue
      const end = edge.a === pin ? edge.b : edge.b === pin && !edge.wind ? edge.a : null
      if (end === null) continue
      const flip = pattern.switches.includes(end)
      visit(
        end,
        flip ? (light === 'gold' ? 'blue' : 'gold') : light,
        edges.filter((e) => e !== edge),
        [...path, end]
      )
    }
  }
  visit(pattern.start, 'gold', pattern.edges, [])
  return paths
}

function play({ key, route, post, index }) {
  const button = (n) => document.querySelector('[data-pin="' + n + '"]')
  const save = () => JSON.parse(localStorage.getItem(key))
  const { letter, hearts } = post
  if (save().index !== index || save().route.length) throw Error('Expected a clean attempt')
  let found = 0
  for (const [step, to] of route.entries()) {
    const last = step === route.length - 1
    const goal = button(letter)
    if (goal.classList.contains('open') !== last) throw Error('Envelope lock at stitch ' + step)
    if (found === hearts.length && !last) {
      goal.click()
      if (save().route.length !== step) throw Error('Premature delivery')
    }
    const target = button(to)
    if (!target.classList.contains('open')) throw Error('Unreachable stitch ' + step)
    if (hearts.includes(to)) {
      if (target.innerText !== String(hearts.indexOf(to) + 1)) throw Error('Incorrect heart number')
      found++
    }
    target.click()
    if (save().route.length !== step + 1) throw Error('Missing stitch ' + step)
  }
  return save().route
}

async function check(engine, viewport) {
  const browser = await engine.launch({
    headless: true,
    args: engine === chromium ? ['--enable-gpu', '--enable-unsafe-swiftshader'] : [],
  })
  try {
    const page = await quietPage(browser, { locale: 'de-DE', reducedMotion: 'reduce', viewport })
    const errors = []
    page.setDefaultTimeout(7500)
    page.on('pageerror', (err) => errors.push(err.message))
    const click = (action, parent = '') =>
      page
        .locator(parent + '[data-action="' + action + '"]')
        .first()
        .evaluate((element) => element.click())
    if (master) await replayClassic(page)
    await page.addInitScript(
      ({ previousKey, preferenceKey, perDistrict, expert, masterKey, modeKey }) => {
        if (expert) {
          localStorage.setItem(masterKey, JSON.stringify(expert))
          localStorage.setItem(modeKey, JSON.stringify('master'))
        } else
          localStorage.setItem(
            previousKey,
            JSON.stringify({
              version: 2,
              index: perDistrict,
              solved: perDistrict,
              route: [0, 3],
              hints: 1,
              undone: 0,
              spent: [0, 1, 0],
              advice: false,
              records: {},
              drafts: {},
            })
          )
        localStorage.setItem(preferenceKey, JSON.stringify({ sound: false }))
      },
      { previousKey, preferenceKey, perDistrict, expert: master ? expertStart() : null, masterKey, modeKey }
    )
    await page.goto(url)
    await click('start')
    let count = 0,
      stitches = 0
    for (let index = perDistrict; index < levels.length; index++) {
      if (index % perDistrict === 0) await click('close', 'dialog .welcome ')
      const { pattern, id } = levels[index]
      const post = { ...pattern.post, hearts: pattern.hearts }
      const paths = routes(pattern)
      assert.ok(paths.length >= 2, id)
      let perfect = 0
      for (const [number, route] of paths.entries()) {
        if (number) {
          await click('rank-' + index, '.result')
          await click('retry-' + index, 'dialog ')
        }
        const collected = route.filter((to) => post.hearts.includes(to))
        assert.equal(collected.length, post.hearts.length)
        const ordered = collected.every((to, i) => to === post.hearts[i])
        if (ordered) perfect++
        assert.deepEqual(await page.evaluate(play, { key: saveKey, route, post, index }), route, id)
        await page.locator('.reward').waitFor()
        const score = await page.locator('.result').innerText()
        assert.equal(Number.parseInt(score), ordered ? 1000 : 800, id)
        await click('letter-' + index, '.reward ')
        assert.equal(await page.locator('dialog .letter li').count(), post.hearts.length)
        await click('close', 'dialog .letter ')
        count++
        stitches += route.length
      }
      assert.equal(perfect, 1, id)
      if (index + 1 < levels.length) await click('next')
    }
    const final = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), saveKey)
    assert.equal(final.solved, levels.length)
    for (let i = perDistrict; i < levels.length; i++) assert.equal(final.records[i].length, 2)
    assert.deepEqual(errors, [])
    console.log('OK ·', engine.name(), count, 'complete deliveries,', stitches, 'stitches')
  } finally {
    await browser.close()
  }
}
await Promise.all([
  check(chromium, { width: 1180, height: 800 }),
  check(webkit, { width: 375, height: 720 }),
])
