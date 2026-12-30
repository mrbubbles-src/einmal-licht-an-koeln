import { wishes } from '../src/ui/wishes.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, masterLevels, nightfall, perDistrict } from '../src/game/levels.ts'
import {
  inOrder,
  collected,
  closed,
  done,
  fly,
  hint,
  history,
  minimum,
  moves,
  pattern,
  ready,
  solution,
  startThread,
  visited,
} from '../src/game/stitch.ts'

for (const [index, level] of [...levels, ...masterLevels].entries()) {
  const kind = index < levels.length ? 'classic' : 'master'
  const i = index % levels.length
  const name = kind + ' · ' + level.id
  const p = level.pattern
  test(name + ' uses unambiguous seams with valid endpoints', () => {
    const keys = new Set()
    assert.ok(p.edges.length < 31)
    for (const { a, b } of p.edges) {
      assert.ok(p.pins[a] && p.pins[b] && a !== b)
      const key = [a, b].sort().join('-')
      assert.equal(keys.has(key), false)
      keys.add(key)
    }
    for (const pin of p.switches) assert.ok(p.pins[pin])
    assert.equal(p.switches.length > 0, i % perDistrict >= nightfall)
    assert.equal(!!p.post, i >= perDistrict)
    const degree = (pin) => p.edges.filter((e) => e.a === pin || e.b === pin).length
    const unique = [p.start, ...p.switches, ...p.hearts]
    if (p.post) {
      assert.equal(degree(p.post.letter), 1)
      unique.push(p.post.letter)
    } else assert.equal(p.hearts.length, 1)
    for (const pin of p.hearts) assert.equal(degree(pin), 2)
    for (const locale of [0, 1]) {
      const rows = wishes(i, locale)
      assert.equal(rows.length, p.hearts.length)
      for (const row of rows) assert.ok(row.sender && row.text.trim())
    }
    assert.equal(new Set(unique).size, unique.length)
    assert.ok(unique.every((pin) => p.pins[pin]))
    for (const point of p.pins)
      assert.ok(p.edges.some((e) => p.pins[e.a] === point || p.pins[e.b] === point))
  })

  test(name + ' can be completed and recovered from every reachable state', () => {
    const seen = new Set()
    const lengths = new Set()
    let wins = 0,
      stranded = 0
    function explore(t, path) {
      const key = [t.pin, t.light, t.mask].join('.')
      if (seen.has(key)) return
      seen.add(key)
      const next = moves(p, t)
      if (done(p, t)) {
        assert.equal(collected(p, t), p.hearts.length)
        for (const heart of p.hearts) assert.equal(path.filter((k) => k === heart).length, 1)
        if (p.post) {
          assert.equal(t.pin, p.post.letter)
          assert.equal(path.at(-1), p.post.letter)
        }
        assert.equal(path.length, p.edges.length)
        assert.equal(t.mask, (1 << p.edges.length) - 1)
        lengths.add(path.length)
        assert.equal(next.length, 0)
        wins++
        return
      }
      const help = hint(p, path)
      assert.ok(help)
      const proposed = [...path.slice(0, path.length - help.undo), help.to]
      const prefix = history(p, proposed)
      assert.equal(prefix.length, proposed.length + 1)
      assert.ok(solution(p, prefix.at(-1)))
      if (help.undo) {
        const previous = history(p, path.slice(0, path.length - help.undo + 1)).at(-1)
        assert.equal(solution(p, previous), null)
      }
      if (!next.length) {
        assert.ok(help.undo > 0)
        stranded++
      }
      for (const flight of next) {
        assert.equal(t.mask & (1 << flight.edge), 0)
        assert.ok(!closed(p, t, flight.to))
        if (p.hearts.includes(flight.to)) assert.ok(!visited(p, t, flight.to))
        if (p.post) {
          if (p.post.letter === flight.to) {
            assert.ok(ready(p, t))
            assert.equal(path.length, p.edges.length - 1)
            assert.equal(collected(p, t), p.hearts.length)
          }
        }
        const edge = p.edges[flight.edge]
        if (edge.wind) assert.equal(t.pin, edge.a)
        if (edge.light) assert.equal(t.light, edge.light)
        const nextState = fly(t, flight)
        assert.equal(nextState.light !== t.light, p.switches.includes(flight.to))
        explore(nextState, [...path, flight.to])
      }
    }
    explore(startThread(p), [])
    assert.ok(wins > 0)
    assert.equal(Math.min(...lengths), minimum(p))
    assert.equal(solution(p).length, minimum(p))
    assert.equal(lengths.size, 1)
    if (kind === 'classic' && i === 0) assert.equal(stranded, 0)
    else assert.ok(stranded > 0)
  })

  // Deliberately do not memoise this traversal. Different orders can end
  // with the same seam mask and must count as different solutions.
  if (p.post)
    test(name + ' has several full routes, one numbered route, and no early delivery', () => {
      const winners = []
      let premature = 0
      function walk(t, path) {
        if (done(p, t)) {
          winners.push(path)
          assert.equal(path.at(-1), p.post.letter)
          assert.equal(path.length, p.edges.length)
          assert.equal(t.mask, (1 << path.length) - 1)
          return
        }
        const next = moves(p, t)
        if (collected(p, t) === p.hearts.length && path.length < p.edges.length - 1) {
          premature++
          assert.equal(ready(p, t), false)
          assert.ok(next.every((f) => f.to !== p.post.letter))
        }
        for (const f of next) walk(fly(t, f), [...path, f.to])
      }
      walk(startThread(p), [])
      assert.ok(premature > 0)
      assert.ok(winners.length >= (kind === 'classic' ? 5 : 4))
      assert.deepEqual(
        winners.filter((path) => inOrder(p, path)),
        [solution(p)]
      )
      const perfect = solution(p)
      for (const path of winners) {
        for (let i = 0; i < path.length; i++) {
          const prefix = path.slice(0, i)
          const stillNumbered = inOrder(p, prefix)
          const canKeepOrder = prefix.every((to, step) => to === perfect[step])
          const advice = hint(p, prefix)
          assert.equal(advice.undo, 0)
          if (canKeepOrder) assert.equal(advice.to, perfect[i])
          assert.equal(!!advice.missedOrder, stillNumbered && !canKeepOrder)
        }
        assert.ok(history(p, path).every((state, step) => ready(p, state) === step >= p.edges.length - 1))
      }
    })
}

test('thread is trimmed after a bogus move, exhausted seams stay closed', () => {
  const p = pattern(
    [
      [0, 0],
      [1, 1],
      [2, 1],
    ],
    'A',
    'A>B B~C',
    'B'
  )
  const h = history(p, [1, 0, 2])
  assert.equal(h.length, 2)
  assert.deepEqual(moves(p, h[1]), [{ edge: 1, to: 2, light: 'blue' }])
  assert.deepEqual(moves(p, { pin: 1, mask: 0, light: 'gold' }), [])
  assert.equal(hint(p, [1, 2]), null)
})
