import test from 'node:test'
import assert from 'node:assert/strict'
import {
  allowance,
  Journey,
  empty,
  recover,
  movesTaken,
  points,
  previousKey,
  pack,
  unpack,
  combine,
  maxBackupBytes,
} from '../src/game/session.ts'
import { levels, masterLevels, nightfall, perDistrict } from '../src/game/levels.ts'
import { solution, minimum, ready, inOrder, collected } from '../src/game/stitch.ts'

test('ignores malformed saves and repairs a broken suffix', () => {
  for (const entry of [
    undefined,
    null,
    true,
    '',
    {},
    { index: '4', route: [] },
    { index: 1.75, route: [3] },
    { index: 1, route: '' },
    { index: -1, route: [] },
    { index: levels.length, route: [] },
  ]) {
    assert.equal(recover(entry), null)
  }
  const route = solution(levels[0].pattern)
  const data = { index: 0, route: [...route.slice(0, 3), '4', ...route], hints: -1, undone: Infinity }
  const repaired = recover(data)
  assert.deepEqual(repaired, { ...empty(), route: route.slice(0, 3) })
  const overlong = recover({ index: 0, route: [...route, ...route], hints: 3, undone: 4 })
  assert.deepEqual(overlong, { ...empty(), solved: 1, route, spent: [3, 0, 0] })
  data.route.splice(0)
  assert.equal(repaired.route.length, 3)
})

test('illegal actions leave the player at the same pin with the same light', () => {
  const journey = new Journey()
  const pin = journey.current.pin
  for (const invalid of [-1, pin, NaN, 123, 0.1, null]) assert.equal(journey.move(invalid), false)
  assert.equal(journey.undo(6), 0)
  assert.equal(journey.next(), false)
  assert.deepEqual(journey.save, empty())
  const to = journey.options[0].to
  assert.ok(journey.move(to))
  assert.equal(journey.move(pin), false)
  assert.equal(journey.progress, 1 / 6)
  assert.equal(journey.current.pin, to)
  assert.equal(journey.undo(999), 1)
  assert.equal(journey.save.undone, 1)
  assert.ok(journey.move(to))
})

test('the steamer can be repaired while preserving the first three stitches', () => {
  const j = new Journey({ ...empty(), index: 1 })
  for (const i of [2, 4, 5, 6, 7, 4, 3, 2]) assert.ok(j.move(i))
  assert.ok(j.stranded)
  assert.equal(j.next(), false)
  const result = j.help()
  assert.deepEqual(result, { undo: 5, to: 0 })
  assert.equal(j.save.route.length, 8)
  assert.equal(j.undo(result.undo), 5)
  assert.deepEqual(j.save.route, [2, 4, 5])
  assert.ok(j.move(result.to))
  assert.equal(j.save.hints, 1)
  assert.equal(j.save.undone, 5)
  assert.ok(solution(j.pattern, j.current))
})

test('night switches act on arrival and rewind in both directions', () => {
  const j = new Journey({ ...empty(), index: nightfall })
  assert.equal(j.current.light, 'gold')
  assert.ok(j.move(1))
  assert.equal(j.current.light, 'blue')
  assert.equal(j.move(5), true)
  assert.equal(j.move(3), false)
  assert.equal(j.move(4), true)
  assert.equal(j.move(3), false)
  assert.equal(j.undo(3), 3)
  assert.equal(j.current.light, 'gold')
  assert.equal(j.move(4), true)
  assert.equal(j.current.light, 'gold')
})

for (const master of [false, true])
  test(
    (master ? 'master' : 'classic') +
      ' · every stitch survives a page reload and only the last reward ends the game',
    () => {
      const boards = master ? masterLevels : levels
      let j = new Journey(empty(master))
      let stitches = 0
      for (const [index, l] of boards.entries()) {
        assert.equal(j.pattern, l.pattern)
        assert.equal(j.progress, 0)
        assert.equal(j.current.light, 'gold')
        for (const to of solution(l.pattern)) {
          assert.equal(j.complete, false)
          assert.equal(j.next(), false)
          assert.ok(j.move(to))
          const checkpoint = new Journey(recover(JSON.parse(JSON.stringify(j.save))))
          assert.deepEqual(checkpoint.current, j.current)
          j = checkpoint
          stitches++
        }
        assert.equal(j.progress, 1)
        assert.equal(j.complete, true)
        assert.equal(j.help(), null)
        assert.equal(j.finale, index === levels.length - 1)
        assert.equal(j.districtEnd, index % perDistrict === perDistrict - 1)
        assert.equal(movesTaken(j.personal), minimum(l.pattern))
        assert.equal(j.perfect, true)
        assert.equal(points(j.pattern, j.personal), 1000)
        assert.deepEqual(unpack(pack(j.save)), j.save)
        assert.equal(j.save.solved, index + 1)
        assert.equal(j.next(), index !== levels.length - 1)
      }
      assert.equal(stitches, master ? 651 : 475)
      assert.equal(j.next(), false)
      assert.equal(j.finale, true)
    }
  )

test('Expert unlocks and records are independent of every Classic file format', () => {
  const first = new Journey(empty(true))
  for (const to of solution(first.pattern)) assert.ok(first.move(to))
  assert.ok(first.next())
  const tip = first.help()
  assert.ok(first.move(tip.to))
  const transfer = unpack(pack(first.save))
  assert.deepEqual(transfer, first.save)
  assert.deepEqual(combine(empty(true), transfer), transfer)
  const classic = advance(1).save
  assert.throws(() => combine(classic, transfer), /Different flight books/)
  assert.throws(() => combine(transfer, classic), /Different flight books/)
  for (const damage of [
    (s) => (s.game = JSON.parse(pack(classic)).game),
    (s) => (s.journey.carried = 1),
    (s) => (s.journey.version = 2),
    (s) => delete s.journey.master,
    (s) => (s.journey.records = classic.records),
    (s) => (s.journey.solved = 2),
  ]) {
    const file = JSON.parse(pack(first.save))
    damage(file)
    assert.equal(unpack(JSON.stringify(file)), null)
  }
  assert.equal(first.remaining, 2)
  assert.equal(new Journey(classic).remaining, 3)
})

function advance(n) {
  const j = new Journey()
  for (let i = 0; i < n; i++) {
    for (const to of solution(j.pattern)) assert.ok(j.move(to))
    assert.ok(j.next())
  }
  return j
}
function reload(j) {
  return new Journey(recover(JSON.parse(JSON.stringify(j.save))))
}

test('old saves keep the actual thread and light, without fabricating a score', () => {
  for (let index = 0; index < perDistrict; index++) {
    const path = solution(levels[index].pattern)
    for (let step = 0; step <= path.length; step++) {
      const old = { index, route: path.slice(0, step), hints: 9, undone: 23 }
      const j = reload(new Journey(recover(old)))
      assert.equal(j.save.index, index)
      assert.deepEqual(j.save.route, old.route)
      assert.equal(j.save.solved, index + Number(step === path.length))
      assert.deepEqual(j.save.records, {})
      assert.equal(j.select(10), index === 9 && step === path.length)
    }
  }
  assert.equal(recover({ index: 10, route: [] }), null)
  assert.equal(recover({ ...empty(), index: 13 }), null)
  assert.equal(recover({ ...empty(), version: 25 }), null)
})

test('no stage skips, even by retrying or replaying an old pattern', () => {
  for (const n of [0, 1, 9, 10, 19, 20, 29]) {
    const j = advance(n)
    for (const v of [-1, 0.5, n + 1, n + 10, NaN]) {
      assert.equal(j.select(v), false)
      assert.equal(j.select(v, true), false)
    }
    const to = solution(j.pattern)[0]
    assert.ok(j.move(to))
    if (n === 0) continue
    assert.ok(j.select(0))
    assert.equal(j.save.solved, n)
    for (const t of solution(j.pattern)) j.move(t)
    const updated = reload(j)
    assert.equal(updated.save.solved, n)
    assert.ok(updated.select(n))
    assert.equal(updated.current.pin, to)
    assert.equal(updated.save.route.length, 1)
    assert.equal(updated.select(n + 1), false)
  }
})

test('three tips per district, including after reload, undo and fresh tries', () => {
  for (const index of [0, 10, 20]) {
    let j = advance(index)
    for (let i = 0; i < allowance; i++) {
      const guidance = j.help()
      assert.equal(j.remaining, allowance - i - 1)
      assert.deepEqual(j.help(), guidance)
      j = reload(j)
      assert.deepEqual(j.help(), guidance)
      assert.ok(j.move(guidance.to))
    }
    assert.equal(j.help(), null)
    j.undo()
    assert.equal(j.help(), null)
    j.select(index, true)
    assert.equal(j.remaining, 0)
    for (const t of solution(j.pattern)) j.move(t)
    assert.ok(j.next())
    assert.equal(j.remaining, 0)
    if (index) {
      assert.ok(j.select(index - 1))
      assert.equal(j.remaining, allowance)
    }
    assert.deepEqual(reload(j).save.spent, j.save.spent)
  }
})

test('confirming a paid hint that rewinds the plane is free, even on the last tip', () => {
  let j = advance(1)
  for (const i of [2, 4, 5, 6, 7, 4, 3, 2]) j.move(i)
  j.save.spent[0] = 2
  assert.deepEqual(j.help(), { undo: 5, to: 0 })
  assert.equal(j.remaining, 0)
  j = reload(j)
  assert.deepEqual(j.rewindHint(), { undo: 0, to: 0 })
  assert.equal(j.save.hints, 1)
  assert.equal(movesTaken(j.save), 8)
  assert.equal(j.remaining, 0)
  assert.deepEqual(reload(j).help(), { undo: 0, to: 0 })
  assert.equal(j.rewindHint(), null)
  assert.ok(j.move(0))
  assert.equal(j.help(), null)
})

const other = [0, 3, 6, 4, 8, 1, 2, 4, 7, 5]

test('Venloer Straße cannot be completed by collecting hearts and leaving stitches out', () => {
  let j = advance(10)
  const { post } = j.pattern
  for (const to of other.slice(0, 7)) assert.ok(j.move(to))
  j = reload(j)
  assert.equal(collected(j.pattern, j.current), 3)
  assert.equal(j.progress, 0.7)
  assert.equal(ready(j.pattern, j.current), false)
  assert.equal(j.move(post.letter), false)
  assert.equal(j.complete, false)
  assert.equal(j.next(), false)
  assert.equal(j.save.solved, 10)
  assert.equal(inOrder(j.pattern, j.save.route), false)
  assert.equal(j.help().undo, 0)
  assert.equal(j.move(4), true)
  assert.equal(j.move(7), true)
  assert.equal(ready(j.pattern, j.current), true)
  assert.equal(j.move(post.letter), true)
  assert.equal(j.complete, true)
  assert.equal(j.perfect, false)
  assert.equal(points(levels[10].pattern, j.save), 750)
  assert.equal(j.next(), true)
})

test('the numbered route is optional and its bonus can be recovered after undo', () => {
  const j = advance(10)
  const good = solution(j.pattern)
  assert.ok(j.move(8))
  assert.equal(inOrder(j.pattern, j.save.route), false)
  assert.equal(j.undo(), 1)
  assert.equal(inOrder(j.pattern, j.save.route), true)
  for (const t of good) assert.ok(j.move(t))
  assert.equal(j.perfect, false)
  assert.equal(points(levels[10].pattern, j.save), 990)
  assert.equal(movesTaken(j.personal), 11)
  assert.equal(j.undo(), 0)
  const ruined = structuredClone(j.save)
  ruined.records[10] = [{ route: [1] }, null, { route: [...good, 1] }]
  assert.equal(recover(ruined).records[10], undefined)
})

test('the city grows with every stitch and undo restores its state', () => {
  const j = advance(10)
  for (const i of [10, 19, 20, 29]) {
    const x = advance(i)
    for (const t of solution(x.pattern)) {
      const old = x.progress
      assert.ok(x.move(t))
      assert.ok(x.progress > old && x.progress <= 1)
      if (!x.complete) {
        assert.equal(x.undo(), 1)
        assert.equal(x.progress, old)
        assert.ok(x.move(t))
      }
    }
    assert.equal(x.progress, 1)
  }
  assert.equal(j.move(j.pattern.post.letter), false)
})

test('portable flight logs validate every turn and reject corrupt files', () => {
  const j = advance(29)
  j.move(solution(j.pattern)[0])
  j.help()
  j.select(19)
  j.move(solution(j.pattern)[0])
  const file = pack(j.save)
  assert.ok(file.length < maxBackupBytes)
  assert.deepEqual(unpack(file), j.save)
  for (const s of ['{', '', 'null', '[]', '{}', pack(empty()).padEnd(maxBackupBytes + 1)])
    assert.equal(unpack(s), null)
  for (const damage of [
    (s) => (s.game = 'something else'),
    (s) => s.journey.route.push(-1),
    (s) => (s.journey.solved = 30),
    (s) => s.journey.records[10][0].route.splice(0, 1),
    (s) => s.journey.drafts[29].route.push('broken'),
    (s) => s.journey.spent.push(1),
    (s) => (s.journey.index = -1),
    (s) => (s.journey.advice = true),
  ]) {
    const object = JSON.parse(file)
    damage(object)
    assert.equal(unpack(JSON.stringify(object)), null)
  }
  const old = recover({ index: 9, route: solution(levels[9].pattern), hints: 6 })
  assert.deepEqual(unpack(pack(old)), old)
})

test('transferring devices keeps the best records, tips spent, unlocks and other drafts', () => {
  const first = advance(11)
  const second = advance(10)
  first.move(solution(first.pattern)[0])
  first.help()
  first.select(2)
  first.move(solution(first.pattern)[0])
  first.help()
  for (const n of other) assert.ok(second.move(n))
  second.select(10, true)
  const goal = solution(second.pattern)
  second.move(goal[0])
  second.undo()
  second.move(goal[0])
  const imported = unpack(pack(second.save))
  const merged = combine(first.save, imported)
  assert.equal(merged.index, 10)
  assert.equal(merged.solved, 11)
  assert.deepEqual(merged.spent, [1, 1, 0])
  assert.deepEqual(merged.route, [goal[0]])
  assert.equal(movesTaken(merged), 2)
  assert.deepEqual(
    merged.records[10].map((r) => points(levels[10].pattern, r)),
    [1000, 800]
  )
  assert.equal(merged.drafts[2].advice, true)
  assert.equal(merged.drafts[11].advice, true)
  assert.deepEqual(combine(merged, imported), merged)
  assert.deepEqual(unpack(pack(merged)), merged)
  assert.deepEqual(
    first.save.records[10].map((r) => points(levels[10].pattern, r)),
    [1000]
  )
  assert.deepEqual(
    second.save.records[10].map((r) => points(levels[10].pattern, r)),
    [800]
  )
  assert.deepEqual(combine(first.save, empty()).solved, 11)
  assert.deepEqual(combine(first.save, empty()).records, first.save.records)
})

test('three best flights prefer full points, then fewer hints and fewer undos', () => {
  let j = advance(10)
  const route = solution(j.pattern)
  for (const [tips, undo] of [
    [1, 1],
    [1, 0],
    [0, 5],
    [0, 5],
    [0, 0],
    [0, 0],
  ]) {
    assert.ok(j.select(10, true))
    if (tips) assert.ok(j.help())
    for (const to of route.slice(0, undo)) assert.ok(j.move(to))
    j.undo(undo)
    for (const to of route) assert.ok(j.move(to))
    assert.ok(j.complete)
    assert.equal(j.perfect, !tips && !undo)
    j = reload(j)
  }
  assert.deepEqual(
    j.save.records[10].map((r) => [points(levels[10].pattern, r), r.hints, r.undone]),
    [
      [1000, 0, 0],
      [950, 0, 5],
      [950, 1, 0],
    ]
  )
  for (const i of [0, 10, 20]) {
    const route = solution(levels[i].pattern)
    assert.equal(points(levels[i].pattern, { route, hints: 3, undone: 1200 }), 700)
    assert.equal(points(levels[i].pattern, { route, hints: 2, undone: 4 }), 860)
  }
  assert.equal(points(levels[10].pattern, { route: other, hints: 3, undone: 15 }), 500)
})

test('v2 upgrades keep unlocks, old town attempts and scores, never transfer replaced routes', () => {
  const old = advance(10).save
  old.version = 2
  delete old.introduced
  delete old.carried
  old.index = 11
  old.solved = 11
  old.drafts[3] = { route: solution(levels[3].pattern).slice(0, 3), hints: 1, undone: 0, advice: true }
  old.spent = [1, 2, 0]
  old.route = [2, 1]
  old.undone = 3
  old.hints = 2
  old.records[10] = [{ route: [0, 3, 4, 2, 5], undone: 0, hints: 0 }]
  const source = structuredClone(old)
  const upgraded = recover(old)
  assert.deepEqual(source, old)
  assert.equal(upgraded.solved, 11)
  assert.equal(upgraded.index, 11)
  assert.equal(upgraded.carried, 11)
  assert.deepEqual(upgraded.introduced, [false, false, false])
  assert.deepEqual(upgraded.route, [])
  assert.deepEqual(upgraded.spent, [1, 0, 0])
  assert.deepEqual(upgraded.drafts[3], old.drafts[3])
  assert.equal(upgraded.records[10], undefined)
  assert.deepEqual(upgraded.records[9], old.records[9])
  assert.equal(upgraded.undone, 0)
  assert.equal(upgraded.hints, 0)
  assert.deepEqual(unpack(pack(upgraded)), upgraded)
  const file = () => JSON.stringify({ game: previousKey, journey: old })
  assert.deepEqual(unpack(file()), upgraded)
  old.records[10][0].route = [0, 3, 5]
  assert.equal(unpack(file()), null)
  old.records = {}
  assert.equal(unpack(file()), null)
})

test('migrating an old post flight does not invalidate a current attempt on another device', () => {
  const local = advance(10)
  const perfect = solution(local.pattern)
  local.move(perfect[0])
  local.save.introduced[1] = true
  const old = recover({ version: 2, index: 10, solved: 10, route: [4, 6], hints: 1 })
  const merged = combine(local.save, old)
  assert.deepEqual(merged.route, [perfect[0]])
  assert.ok(merged.introduced[1])
})

test('reset counts undone stitches and retains hints until this flight is finished', () => {
  for (const master of [false, true]) {
    const j = new Journey(empty(master))
    const path = solution(j.pattern)
    j.help()
    j.move(path[0])
    j.undo()
    for (const to of path.slice(0, 2)) j.move(to)
    j.select(0, true)
    const resumed = new Journey(unpack(pack(j.save)))
    assert.deepEqual(resumed.save.route, [])
    assert.equal(resumed.save.undone, 3)
    assert.equal(resumed.save.hints, 1)
    assert.equal(resumed.remaining, allowance - 1)
    for (const to of path) resumed.move(to)
    assert.ok(resumed.complete)
    assert.equal(resumed.perfect, false)
    assert.equal(points(j.pattern, resumed.save.records[0][0]), points(j.pattern, { route: path, hints: 0, undone: 0 }) - 80)
    resumed.select(0, true)
    assert.equal(resumed.save.hints + resumed.save.undone, 0)
  }
})
