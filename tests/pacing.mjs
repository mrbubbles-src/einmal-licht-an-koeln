// A sensitivity check for pacing. These are assumptions, not human measurements.
import { levels, masterLevels, districts, perDistrict } from '../src/game/levels.ts'
import { startThread, moves, fly, done, solution } from '../src/game/stitch.ts'

const journey = process.argv.includes('--master') ? masterLevels : levels
let seed = 73
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

function play(levels) {
  let choices = 0,
    forced = 0,
    rescues = 0,
    undone = 0
  for (const { pattern } of levels) {
    const stack = [startThread(pattern)]
    let retries = 0
    while (!done(pattern, stack.at(-1))) {
      let options = moves(pattern, stack.at(-1))
      if (options.length === 0) {
        while (!solution(pattern, stack.at(-1))) {
          stack.pop()
          undone++
        }
        retries++
        rescues++
        options = moves(pattern, stack.at(-1))
      }
      const lookAhead = retries >= 2 || random() < 0.45
      if (options.length > 1) {
        choices++
        if (lookAhead) {
          const safe = options.filter((candidate) => solution(pattern, fly(stack.at(-1), candidate)))
          if (safe.length) options = safe
        }
      } else forced++
      const next = options[Math.floor(random() * options.length)]
      stack.push(fly(stack.at(-1), next))
    }
  }
  const seconds = choices * 2.7 + forced * 0.98 + undone * 0.53 + rescues * 3.4 + levels.length * 4.85 + 14
  return { choices, forced, rescues, undone, seconds }
}
// A separate, exact statistic: the probability of finishing without
// undo while choosing uniformly among all legal buttons at every step.
function chances(p, state, stats) {
  const key = [state.pin, state.light, state.mask].join('-')
  stats.states.add(key)
  if (done(p, state)) {
    stats.routes++
    return 1
  }
  const options = moves(p, state)
  if (!options.length) stats.exits.add(key)
  return options.reduce((total, move) => total + chances(p, fly(state, move), stats) / options.length, 0)
}

for (const [i, district] of districts.entries()) {
  const levels = journey.slice(i * perDistrict, (i + 1) * perDistrict)
  const trials = Array.from({ length: 2000 }, () => play(levels)).sort((a, b) => a.seconds - b.seconds)
  let visited = 0,
    exits = 0
  let chance = 0,
    routes = 0,
    seams = 0,
    wishes = 0
  console.log(district)
  for (const level of levels) {
    const stats = { states: new Set(), exits: new Set(), routes: 0 }
    const p = level.pattern
    const hearts = p.hearts.length
    const probability = chances(p, startThread(p), stats)
    routes += stats.routes
    seams += p.edges.length
    wishes += hearts
    console.log(
      level.name[0],
      { seams: p.edges.length, hearts, routes: stats.routes },
      (100 * probability).toFixed(2) + '%'
    )
    visited += stats.states.size
    exits += stats.exits.size
    chance += probability
  }
  console.log({ seams, wishes, routes, states: visited, deadEnds: exits, mean: chance / perDistrict })
  for (const percentile of [10, 50, 90]) {
    console.log('P' + percentile, trials[Math.floor((trials.length * percentile) / 100)])
  }
}
