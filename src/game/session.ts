import { validPrevious } from './previous.ts'
import { districts, levels, masterLevels, perDistrict } from './levels.ts'
import { done, history, hint, inOrder, moves, type Pattern, type Thread } from './stitch.ts'

export const allowance = 3
export const legacyKey = 'koeln.stitch.v1'
export const previousKey = 'koeln.stitch.v2'
export const saveKey = 'koeln.stitch.v3'
export const masterKey = 'koeln.meisterflug.v1'
export const modeKey = 'koeln.flightMode'
export const preferenceKey = legacyKey + '.prefs'

export interface Result {
  route: number[]
  hints: number
  undone: number
}
interface Attempt extends Result {
  advice: boolean
}
export interface Save extends Attempt {
  version: 3
  // An absent flag keeps the original flight book byte-compatible with v3.
  master?: true
  // Only needed after restarting an older journey with missing per-level records.
  visited?: number
  index: number
  solved: number
  carried: number
  introduced: boolean[]
  spent: number[]
  records: Record<number, Result[]>
  drafts: Record<number, Attempt>
}

export const movesTaken = (result: Result) => result.route.length + result.undone
export const maximum = 1000

// Each attempt starts with its own clean-flight bonuses. The district's
// shared hint allowance is never refilled by restarting a pattern.
export function points(pattern: Pattern, run: Result) {
  const order = inOrder(pattern, run.route) ? 200 : 0
  const tips = 50 * Math.max(0, allowance - run.hints)
  const flight = Math.max(0, 150 - 10 * run.undone)
  return 500 + order + tips + flight
}

function attempt(): Attempt {
  return { route: [], hints: 0, undone: 0, advice: false }
}
export function empty(master = false): Save {
  return {
    version: 3,
    ...(master ? { master: true as const } : {}),
    index: 0,
    solved: 0,
    carried: 0,
    introduced: districts.map(() => false),
    ...attempt(),
    spent: districts.map(() => 0),
    records: {},
    drafts: {},
  }
}

// A new journey resets the itinerary, but discoveries survive in its flight log.
export function discoveries(book: Save | null) {
  return book
    ? Math.max(book.solved, book.visited ?? 0, ...Object.keys(book.records).map((i) => Number(i) + 1))
    : 0
}

// Each Expert district needs its own Classic chapter AND the previous
// Expert chapter. A v4 visit is proof of access only to that district.
export function expertAccess(classic: Save | null, master: Save | null, area: number) {
  const offset = area * perDistrict
  const completed = (n: number) => Math.max(0, Math.min(perDistrict, n))
  const local = completed(discoveries(classic) - offset)
  const previous = area === 0 ? perDistrict : completed((master?.solved ?? 0) - offset + perDistrict)
  const visited =
    !!master?.master &&
    (discoveries(master) > offset ||
      master.introduced[area] ||
      master.index > offset ||
      (master.index === offset && !!(master.hints || movesTaken(master) || offset)) ||
      Boolean(master.drafts[offset]))
  const allowed = Boolean(districts[area]) && previous === perDistrict && (local === perDistrict || visited)
  return { local, previous, visited, allowed }
}
export function expertAvailable(classic: Save | null, master: Save | null) {
  return expertAccess(classic, master, 0).allowed
}

export function restart(save: Save, classic: Save | null = null) {
  const fresh = empty(save.master)
  fresh.records = save.records
  const seen = discoveries(save)
  if (seen > discoveries(fresh)) fresh.visited = seen
  // Even an unfinished district from a v4 Expert backup retains its access.
  if (save.master) {
    const area = Math.floor(seen / perDistrict)
    if (
      districts[area] &&
      discoveries(classic) < (area + 1) * perDistrict &&
      seen % perDistrict === 0 &&
      expertAccess(null, save, area).visited
    )
      fresh.introduced[area] = true
  }
  return fresh
}

const count = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? Math.min(value, 1_000_000) : 0

function clean(p: Pattern, raw: unknown): Attempt | null {
  if (!raw || typeof raw !== 'object') return null
  const { route, hints, undone, advice } = raw as Attempt
  if (!Array.isArray(route)) return null
  const steps = history(p, route.slice(0, p.edges.length))
  const n = steps.length - 1
  const used = Math.min(allowance, count(hints))
  return {
    route: route.slice(0, n),
    hints: used,
    undone: count(undone),
    advice: advice === true && used > 0 && n === route.length && !done(p, steps[n]),
  }
}

const finished = (pattern: Pattern, r: Result) => {
  const steps = history(pattern, r.route)
  return done(pattern, steps[steps.length - 1])
}

function topThree(pattern: Pattern, runs: Result[]) {
  // A personal podium should not fill with three copies of the same score.
  const rank = (a: Result, b: Result) =>
    points(pattern, b) - points(pattern, a) || a.hints - b.hints || a.undone - b.undone
  return runs
    .sort(rank)
    .filter((r, i) => !i || rank(r, runs[i - 1]) !== 0)
    .slice(0, 3)
}

// A v1 win proves the first chapter was unlocked, but not how many moves
// it took per level: the earlier counters ran across the whole trip.
export function recover(data: unknown): Save | null {
  if (!data || typeof data !== 'object') return null
  const raw = data as Partial<Omit<Save, 'version'>> & { version?: number }
  const { index, version, master } = raw
  if (master !== undefined && (master !== true || version !== 3)) return null
  const boards = master ? masterLevels : levels
  if (typeof index !== 'number' || !Number.isInteger(index) || !boards[index]) return null
  if (version !== undefined && version !== 2 && version !== 3) return null
  if (!version && index >= perDistrict) return null
  if (version && index > count(raw.solved)) return null
  if (!Array.isArray(raw.route)) return null
  // The old post boards had optional seams. Their flights cannot be
  // replayed or ranked against the new ones, even for matching pin IDs.
  const replaced = (i: number) => version === 2 && i >= perDistrict
  const current = replaced(index) ? attempt() : clean(boards[index].pattern, raw)
  if (!current) return null
  const saved = empty(master)
  if (version === 3 && count(raw.visited)) saved.visited = Math.min(boards.length, count(raw.visited))
  saved.index = index
  saved.solved = index + Number(finished(boards[index].pattern, current))
  if (!version) {
    saved.spent[0] = current.hints
    saved.route = current.route
    return saved
  }
  saved.solved = Math.min(boards.length, Math.max(saved.solved, count(raw.solved)))
  if (!master) saved.carried = version === 2 ? saved.solved : Math.min(saved.solved, count(raw.carried))
  saved.introduced = districts.map((_, i) => version === 3 && raw.introduced?.[i] === true)
  Object.assign(saved, current)
  saved.spent = districts.map((_, i) =>
    replaced(i * perDistrict) ? 0 : Math.min(allowance, count(raw.spent?.[i]))
  )
  const district = Math.floor(index / perDistrict)
  saved.spent[district] = Math.max(saved.spent[district], current.hints)
  for (let i = 0; i < boards.length; i++) {
    if (replaced(i)) continue
    const pattern = boards[i].pattern
    const list = raw.records?.[i]
    if (Array.isArray(list)) {
      const entries: Result[] = []
      for (const item of list.slice(0, 3)) {
        const run = clean(pattern, item)
        if (!run || run.route.length !== item.route.length || !finished(pattern, run)) continue
        entries.push({ route: run.route, hints: run.hints, undone: run.undone })
      }
      if (entries.length) saved.records[i] = topThree(pattern, entries)
    }
    const draft = clean(pattern, raw.drafts?.[i])
    if (i !== index && i <= saved.solved && draft && !finished(pattern, draft)) saved.drafts[i] = draft
  }
  return saved
}

export class Journey {
  save: Save
  states: Thread[]
  constructor(save = empty()) {
    this.save = save
    this.states = history(this.pattern, save.route)
  }
  get levels() {
    return this.save.master ? masterLevels : levels
  }
  get level() {
    return this.levels[this.save.index]
  }
  get district() {
    return Math.floor(this.save.index / perDistrict)
  }
  get position() {
    return this.save.index % perDistrict
  }
  get pattern() {
    return this.level.pattern
  }
  get current() {
    return this.states[this.states.length - 1]
  }
  get options() {
    return moves(this.pattern, this.current)
  }
  progressAt(step: number) {
    return step / this.pattern.edges.length
  }
  get progress() {
    return this.progressAt(this.save.route.length)
  }
  get complete() {
    return done(this.pattern, this.current)
  }
  get stranded() {
    return !this.complete && !this.options.length
  }
  get districtEnd() {
    return this.complete && this.position === perDistrict - 1
  }
  get finale() {
    return this.complete && this.save.index === this.levels.length - 1
  }
  get remaining() {
    return allowance - this.save.spent[this.district]
  }
  get guidance() {
    return this.save.advice ? hint(this.pattern, this.save.route) : null
  }
  get personal() {
    return this.save.records[this.save.index]?.[0]
  }
  get perfect() {
    return this.complete && points(this.pattern, this.save) === maximum
  }
  move(to: number) {
    if (!this.options.some((f) => f.to === to)) return false
    const s = this.save
    s.advice = false
    s.route.push(to)
    this.states = history(this.pattern, s.route)
    if (this.complete) {
      s.solved = Math.max(s.solved, s.index + 1)
      const result = { route: [...s.route], hints: s.hints, undone: s.undone }
      s.records[s.index] = topThree(this.pattern, [...(s.records[s.index] ?? []), result])
    }
    return true
  }
  undo(n = 1) {
    if (this.complete) return 0
    const count = Math.max(0, Math.min(n, this.save.route.length))
    if (!count) return 0
    this.save.route.splice(this.save.route.length - count, count)
    this.states = history(this.pattern, this.save.route)
    this.save.advice = false
    this.save.undone += count
    return count
  }
  help() {
    if (this.save.advice) return this.guidance
    if (this.remaining < 1) return null
    const next = hint(this.pattern, this.save.route)
    if (next) {
      this.save.hints++
      this.save.spent[this.district]++
      this.save.advice = true
    }
    return next
  }
  rewindHint() {
    const next = this.guidance
    if (!next?.undo) return null
    this.undo(next.undo)
    this.save.advice = true
    return this.guidance
  }
  select(index: number, retry = false) {
    const s = this.save
    if (!Number.isInteger(index) || !this.levels[index] || index > s.solved) return false
    if (index === s.index && !retry) return true
    if (index !== s.index && !this.complete && (s.route.length || s.undone || s.hints)) {
      s.drafts[s.index] = { route: s.route, hints: s.hints, undone: s.undone, advice: s.advice }
    }
    // Only a completed flight earns a fresh attempt. A restart of an
    // unfinished pattern unravels every remaining stitch, including drafts.
    if (index === s.index && !this.complete) {
      this.undo(s.route.length)
      return true
    }
    Object.assign(s, s.drafts[index] ?? attempt())
    delete s.drafts[index]
    s.index = index
    this.states = history(this.pattern, s.route)
    if (retry) this.undo(s.route.length)
    return true
  }
  next() {
    if (!this.complete || this.finale) return false
    return this.select(this.save.index + 1)
  }
}

// Export only progress, never browser preferences or account information.
// Files are small enough to validate every saved route before offering a restore.
export const maxBackupBytes = 65536
export function pack(save: Save) {
  return JSON.stringify({ game: save.master ? masterKey : saveKey, journey: recover(save) })
}

export function unpack(text: string): Save | null {
  if (text.length > maxBackupBytes) return null
  try {
    const data = JSON.parse(text)
    if (data?.game === previousKey && data.journey?.version === 2) {
      return validPrevious(data.journey) ? recover(data.journey) : null
    }
    if (data?.journey?.version !== 3 || data.game !== (data.journey.master ? masterKey : saveKey))
      return null
    const save = recover(data.journey)
    // A current file must round-trip exactly. Old unlocks are retained
    // even if the corresponding board has since been replaced.
    if (!save || JSON.stringify(save) !== JSON.stringify(data.journey)) return null
    for (let i = save.master ? 0 : Math.max(save.carried, perDistrict); i < save.solved; i++)
      if (!save.records[i]?.length) return null
    return save
  } catch {
    return null
  }
}

// Prefer the journey from the file if two attempts concern the same pattern.
// Preserve all other unfinished flights, unlocks and personal records.
export function combine(here: Save, incoming: Save): Save {
  if (here.master !== incoming.master) throw new Error('Different flight books')
  const boards = here.master ? masterLevels : levels
  const merged = recover(incoming)!
  merged.solved = Math.max(merged.solved, here.solved)
  merged.carried = Math.max(merged.carried, here.carried)
  if (here.visited) merged.visited = Math.max(here.visited, merged.visited ?? 0)
  merged.introduced = merged.introduced.map((seen, i) => seen || here.introduced[i])
  merged.spent = merged.spent.map((used, n) => Math.max(used, here.spent[n]))
  for (let i = 0; i < boards.length; i++) {
    const more = here.records[i]
    if (more) merged.records[i] = topThree(boards[i].pattern, [...(merged.records[i] ?? []), ...more])
    if (merged.drafts[i]) continue
    const attempt = here.index === i ? here : here.drafts[i]
    if (attempt && (movesTaken(attempt) || attempt.hints) && !finished(boards[i].pattern, attempt)) {
      const { route, hints, undone, advice } = attempt
      const open = { route, hints, undone, advice }
      // An empty import (including a retired v2 pattern) has no attempt
      // to favour over an actual local flight on that same board.
      if (i !== merged.index) merged.drafts[i] = open
      else if (!movesTaken(merged) && !merged.hints) Object.assign(merged, open)
    }
  }
  return recover(merged)!
}
