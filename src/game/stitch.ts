export type Light = 'gold' | 'blue'
export type Point = readonly [number, number]
export interface Seam {
  a: number
  b: number
  wind: boolean
  light?: Light
}

export interface Pattern {
  pins: Point[]
  edges: Seam[]
  start: number
  switches: number[]
  incident: number[]
  hearts: number[]
  post?: {
    letter: number
  }
}

export interface Thread {
  pin: number
  mask: number
  light: Light
}

export interface Flight {
  edge: number
  to: number
  light: Light
}

const index = (name: string) => name.charCodeAt(0) - 65

// A-B ordinary, A>B downwind, A*B starlight, A~B moonlight.
// A seam may be stitched only once, in all three districts.
export function pattern(pins: Point[], start: string, stitches: string, change = '', hearts = ''): Pattern {
  const edges = stitches
    .trim()
    .split(/\s+/)
    .map((key) => {
      const [a, kind, b] = key
      const light: Light | undefined = kind === '*' ? 'gold' : kind === '~' ? 'blue' : undefined
      return { a: index(a), b: index(b), wind: kind === '>', light }
    })
  const incident = pins.map(() => 0)
  edges.forEach(({ a, b }, edge) => {
    incident[a] |= 1 << edge
    incident[b] |= 1 << edge
  })
  return {
    pins,
    start: index(start),
    edges,
    incident,
    switches: Array.from(change, index),
    hearts: Array.from(hearts, index),
  }
}

// A single wish in the Old Town is unnumbered. Later letters add a
// numbered order bonus and an envelope at the end of the last seam.
export function letter(
  pins: Point[],
  start: string,
  stitches: string,
  change: string,
  hearts: string,
  goal: string
): Pattern {
  return {
    ...pattern(pins, start, stitches, change, hearts),
    post: { letter: index(goal) },
  }
}

export function visited(p: Pattern, t: Thread, pin: number) {
  return pin === p.start || (p.incident[pin] & t.mask) !== 0
}

export function closed(p: Pattern, t: Thread, pin: number) {
  return p.hearts.includes(pin) && visited(p, t, pin)
}

export function collected(p: Pattern, t: Thread) {
  return p.hearts.filter((pin) => visited(p, t, pin)).length
}

// A different order is always legal. Only the gold bonus depends on it.
export function inOrder(p: Pattern, route: number[]) {
  if (!p.post) return true
  const { hearts } = p
  let next = 0
  for (const to of route) {
    if (!hearts.includes(to)) continue
    if (to !== hearts[next]) return false
    next++
  }
  return true
}

const full = (p: Pattern) => (1 << p.edges.length) - 1

export function ready(p: Pattern, t: Thread) {
  if (!p.post) return false
  const last = p.incident[p.post.letter]
  return (t.mask | last) === full(p) && collected(p, t) === p.hearts.length
}

export function startThread(p: Pattern): Thread {
  return { pin: p.start, mask: 0, light: 'gold' }
}

export function moves(p: Pattern, t: Thread): Flight[] {
  if (done(p, t)) return []
  const choices: Flight[] = []
  p.edges.forEach(({ a, b, wind, light }, edge) => {
    if (t.mask & (1 << edge) || (light && t.light !== light)) return
    const to = a === t.pin ? b : b === t.pin && !wind ? a : -1
    if (to < 0 || closed(p, t, to) || (p.post?.letter === to && !ready(p, t))) return
    const flip = p.switches.includes(to)
    choices.push({ edge, to, light: flip ? (t.light === 'gold' ? 'blue' : 'gold') : t.light })
  })
  return choices
}

export function fly(t: Thread, flight: Flight): Thread {
  return { pin: flight.to, mask: t.mask | (1 << flight.edge), light: flight.light }
}

export const done = (p: Pattern, t: Thread) =>
  t.mask === full(p) && (!p.post || (t.pin === p.post.letter && ready(p, t)))

export function history(p: Pattern, route: number[]): Thread[] {
  let thread = startThread(p)
  const steps = [thread]
  for (const to of route) {
    const choice = moves(p, thread).find((f) => f.to === to)
    if (!choice) break
    steps.push((thread = fly(thread, choice)))
  }
  return steps
}

// Every move consumes one seam. Two prefixes leading to the same mask,
// light and button have identical continuations. Keep the two searches
// separate so a failed attempt at the bonus can never block an ordinary win.
const memory = new WeakMap<Pattern, Map<number, Flight | null>>()
function next(p: Pattern, t: Thread, ordered: boolean): Flight | null {
  let cache = memory.get(p)
  if (!cache) memory.set(p, (cache = new Map()))
  const key = t.mask * 256 + t.pin * 4 + Number(t.light === 'blue') * 2 + Number(ordered)
  const known = cache.get(key)
  if (known !== undefined) return known
  const hearts = ordered ? p.hearts : undefined
  for (const flight of moves(p, t)) {
    if (hearts?.includes(flight.to) && flight.to !== hearts[collected(p, t)]) continue
    const to = fly(t, flight)
    if (done(p, to) || next(p, to, ordered)) {
      cache.set(key, flight)
      return flight
    }
  }
  cache.set(key, null)
  return null
}

export function minimum(p: Pattern) {
  return p.edges.length
}

export function solution(p: Pattern, t = startThread(p)): number[] | null {
  const path: number[] = []
  const ordered = !!p.post && !!next(p, t, true)
  while (!done(p, t)) {
    const flight = next(p, t, ordered)
    if (!flight) return null
    path.push(flight.to)
    t = fly(t, flight)
  }
  return path
}

// Leave as much of the player's route intact as possible.

export function hint(p: Pattern, route: number[]) {
  const states = history(p, route)
  if (done(p, states[states.length - 1])) return null
  for (let i = states.length - 1; i >= 0; i--) {
    const path = solution(p, states[i])
    if (!path?.length) continue
    // A valid detour can rule out the numbered finish before the player
    // touches a wrong heart. Explain this only when a hint was requested.
    const step = { undo: route.length - i, to: path[0] }
    if (!step.undo && p.post && inOrder(p, route) && !next(p, states[i], true))
      return { ...step, missedOrder: true as const }
    return step
  }
  return null
}
