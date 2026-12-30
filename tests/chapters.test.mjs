import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import {
  Journey,
  empty,
  recover,
  pack,
  unpack,
  combine,
  restart,
  discoveries,
  expertAccess,
  expertAvailable,
} from '../src/game/session.ts'
import { levels, masterLevels, perDistrict, districts } from '../src/game/levels.ts'
import { solution } from '../src/game/stitch.ts'
import { places, portraits } from '../src/game/places.ts'
import { guide } from '../src/ui/controls.ts'
import { words } from '../src/ui/words.ts'

function through(count, master = false) {
  const j = new Journey(empty(master))
  for (let n = 0; n < count; n++) {
    assert.ok(j.select(n))
    if (n % perDistrict === 1) j.help()
    for (const to of solution(j.pattern)) assert.ok(j.move(to))
    assert.ok(j.complete)
  }
  return j.save
}

test('Classic opens Expert one district at a time, independently of stars or hints', () => {
  assert.equal(expertAvailable(null, null), false)
  assert.equal(expertAvailable(null, empty(true)), false)
  assert.equal(expertAvailable(through(9), null), false)
  const classic = through(10)
  assert.equal(classic.records[1][0].hints, 1)
  assert.ok(expertAvailable(classic, null))
  assert.equal(expertAccess(classic, null, 1).allowed, false)
  assert.equal(expertAccess(through(30), null, 1).allowed, false)
  assert.equal(expertAccess(through(20), through(9, true), 1).allowed, false)
  assert.equal(expertAccess(through(19), through(10, true), 1).allowed, false)
  assert.equal(expertAccess(through(20), through(10, true), 1).allowed, true)
  assert.equal(expertAccess(through(29), through(20, true), 2).allowed, false)
  assert.equal(expertAccess(through(30), through(19, true), 2).allowed, false)
  assert.equal(expertAccess(through(30), through(20, true), 2).allowed, true)
  assert.equal(expertAccess(through(30), through(30, true), 3).allowed, false)
})

test('old Expert players keep started areas, not a free pass into future ones', () => {
  for (const n of [0, 3, 7, 10, 14, 20, 29]) {
    const j = new Journey(through(n, true))
    const area = Math.floor(n / perDistrict)
    if (n && n % perDistrict === 0) assert.equal(expertAccess(null, j.save, area).allowed, false)
    j.select(n)
    j.save.introduced[area] = true
    j.move(solution(j.pattern)[0])
    const imported = unpack(pack(j.save))
    assert.deepEqual(imported, j.save)
    assert.ok(expertAvailable(null, imported))
    assert.ok(expertAccess(null, imported, area).allowed)
    assert.equal(expertAccess(null, imported, area + 1).allowed, false)
    assert.deepEqual(recover(imported), imported)
    const fresh = restart(imported)
    assert.ok(expertAvailable(null, fresh))
    if (area) assert.equal(expertAccess(null, fresh, area).allowed, false)
    assert.ok(expertAccess(null, restart(fresh), area).visited)
    assert.deepEqual(unpack(pack(fresh)), fresh)
  }
})

test('replays keep the guide and Classic credit without restoring open drafts', () => {
  for (const n of [4, 10, 20, 30]) {
    const s = through(n)
    const fresh = restart(s)
    assert.deepEqual(fresh.records, s.records)
    assert.equal(fresh.solved, 0)
    assert.deepEqual(fresh.spent, [0, 0, 0])
    assert.equal(discoveries(fresh), n)
    assert.equal(expertAvailable(fresh, null), n >= perDistrict)
    assert.deepEqual(unpack(pack(fresh)), fresh)
  }
  const old = recover({ version: 2, solved: 20, index: 19, route: [] })
  const replay = restart(old)
  assert.equal(discoveries(replay), 20)
  assert.equal(discoveries(combine(replay, empty())), 20)
  assert.equal(discoveries(combine(empty(), replay)), 20)
  assert.equal(discoveries(unpack(pack(replay))), 20)
})

test('each of the 30 places has two original texts, a source and a rendered illustration', () => {
  assert.equal(places.length, levels.length)
  assert.equal(portraits.length, districts.length)
  assert.equal(new Set(places.map((p) => p.headline[0])).size, levels.length)
  for (const [i, p] of places.entries()) {
    const id = levels[i].id
    assert.equal(masterLevels[i].id, id)
    assert.equal(new URL(p.url).protocol, 'https:')
    assert.ok(p.source.length >= 3)
    for (const lang of [0, 1]) {
      assert.ok(p.headline[lang].length > 5)
      assert.ok(p.text[lang].length > 80)
      assert.doesNotMatch(p.text[lang], /[<>]/)
    }
    assert.ok(statSync(new URL('../src/ui/prints/' + id + '.webp', import.meta.url)).size > 5000)
  }
})

test('both flight keys stay visible without listing routes, regardless of optional shortcuts', () => {
  for (const expert of [false, true]) {
    const j = new Journey(empty(expert))
    for (const lang of [0, 1]) {
      for (const enabled of [false, true]) {
        const panel = guide(j, lang, 'controls', enabled, false)
        for (const key of ['Enter', words.spaceKey[lang], '⌫', 'Tab', 'Esc', '←', '→'])
          assert.ok(panel.includes(`<kbd>${key}</kbd>`))
        for (const key of ['H', 'Z', 'M']) assert.equal(panel.includes(`<kbd>${key}</kbd>`), enabled)
        assert.doesNotMatch(panel, /data-action="(?:fly-|plan")|<kbd>P<\/kbd>|Flugplan|Flight plan/)
        const orbit = guide(j, lang, 'controls', enabled, true)
        assert.ok(orbit.includes(words.advance[lang]))
        assert.doesNotMatch(orbit, /<kbd>Enter<\/kbd>/)
      }
    }
  }
})
