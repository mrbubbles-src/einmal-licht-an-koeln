import test from 'node:test'
import assert from 'node:assert/strict'
import { levels, masterLevels, perDistrict } from '../src/game/levels.ts'
import { startThread, moves, fly, done, collected } from '../src/game/stitch.ts'

// A player can often spot a bridge that would cut off a whole patch.
// The stricter pass skips moves that split the unused thread into islands.
function connected(pattern, state) {
  const buttons = new Set([state.pin])
  let mask = state.mask
  for (const pin of buttons) {
    for (const [i, edge] of pattern.edges.entries()) {
      if (mask & (1 << i) || (edge.a !== pin && edge.b !== pin)) continue
      mask |= 1 << i
      buttons.add(edge.a === pin ? edge.b : edge.a)
    }
  }
  return mask === (1 << pattern.edges.length) - 1
}

// Count decisions on the easiest complete route. Buying a few extra
// stitches by hopping onto a branch that also wins is not a trap.
// A losing choice must still allow four legal stitches, including itself.
function decisions(pattern, ordered = false, skipIslands = false) {
  function visit(state) {
    if (done(pattern, state)) return { wins: 1, forks: 0, length: 0 }
    const next = moves(pattern, state)
      .filter(
        (move) =>
          !ordered ||
          !pattern.hearts.includes(move.to) ||
          move.to === pattern.hearts[collected(pattern, state)]
      )
      .map((move) => fly(state, move))
      .filter((next) => !skipIslands || connected(pattern, next))
      .map(visit)
    const wins = next.reduce((sum, n) => sum + n.wins, 0)
    const delayed = next.some((n) => !n.wins && n.length >= 3)
    const easiest = Math.min(...next.filter((n) => n.wins).map((n) => n.forks))
    return { wins, forks: easiest + Number(delayed), length: Math.max(0, ...next.map((n) => n.length + 1)) }
  }
  return visit(startThread(pattern))
}

for (const [i, classic] of levels.entries()) {
  test(classic.id + ' · Expert requires more forward planning with or without the numbers', () => {
    const expert = masterLevels[i]
    assert.equal(expert.id, classic.id)
    assert.notDeepEqual(expert.pattern, classic.pattern)
    const district = Math.floor(i / perDistrict)
    for (const ordered of expert.pattern.post ? [false, true] : [false]) {
      const earlier = decisions(classic.pattern, ordered)
      const now = decisions(expert.pattern, ordered)
      const intact = decisions(expert.pattern, ordered, true)
      assert.equal(now.wins, intact.wins)
      if (ordered) assert.equal(now.wins, 1)
      else assert.ok(now.wins >= 4)
      assert.ok(now.forks > earlier.forks)
      assert.ok(now.forks >= (ordered ? [0, 3, 4] : [1, 3, 5])[district])
      assert.ok(intact.forks >= (district === 0 ? 1 : 2))
    }
  })
}
