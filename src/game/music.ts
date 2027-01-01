import type { Story } from './story.ts'
import { Dialogue } from './dialogue.ts'
import { Orchestra, type Voice } from './instruments.ts'
import { levels, nightfall, perDistrict } from './levels.ts'

// Three-quarter time. Bass, fifth, two inner strings and six eighths of
// melody. Zero is a rest. Parts enter as the town fills in.
const score = [
  [38, 45, 54, 57, 74, 0, 78, 76, 0, 69],
  [35, 42, 50, 54, 71, 0, 0, 66, 0, 0],
  [31, 38, 47, 50, 67, 0, 69, 71, 0, 74],
  [33, 40, 47, 52, 69, 0, 0, 64, 0, 0],
  [30, 37, 45, 50, 66, 0, 69, 74, 0, 76],
  [31, 38, 47, 50, 78, 0, 79, 78, 0, 74],
  [33, 40, 45, 52, 76, 0, 0, 71, 69, 0],
  [38, 45, 54, 57, 74, 0, 0, 0, 0, 0],

  [35, 42, 50, 54, 78, 0, 0, 74, 0, 71],
  [30, 37, 45, 49, 73, 0, 0, 69, 0, 0],
  [31, 38, 47, 50, 71, 0, 74, 0, 0, 78],
  [38, 45, 54, 57, 76, 74, 0, 69, 0, 0],
  [28, 35, 43, 50, 67, 0, 71, 74, 0, 76],
  [31, 38, 47, 50, 79, 0, 0, 78, 0, 74],
  [33, 40, 47, 52, 76, 0, 81, 0, 78, 76],
  [33, 40, 49, 52, 73, 0, 0, 0, 0, 69],

  [38, 45, 54, 57, 74, 0, 78, 76, 0, 69],
  [37, 45, 52, 57, 73, 0, 0, 76, 0, 0],
  [35, 42, 50, 54, 71, 0, 74, 78, 0, 81],
  [33, 40, 45, 52, 76, 0, 0, 0, 0, 0],
  [31, 38, 47, 50, 0, 0, 79, 78, 0, 74],
  [30, 37, 45, 50, 69, 0, 0, 66, 0, 0],
  [28, 35, 43, 50, 64, 0, 0, 67, 0, 69],
  [33, 40, 47, 52, 0, 0, 0, 0, 0, 0],
]
// Each district answers the opening waltz with its own middle eight.
// Changing the view never cuts off the current bar.
const answers = [
  score.slice(8, 16),
  [
    [31, 38, 47, 50, 71, 0, 74, 79, 0, 78],
    [33, 40, 49, 52, 76, 0, 73, 69, 0, 0],
    [30, 37, 45, 49, 66, 0, 69, 73, 0, 74],
    [35, 42, 50, 54, 78, 0, 0, 74, 71, 0],
    [28, 35, 43, 50, 67, 0, 71, 74, 0, 71],
    [31, 38, 47, 50, 69, 67, 0, 62, 0, 0],
    [33, 40, 47, 52, 64, 0, 69, 74, 0, 76],
    [33, 40, 49, 52, 73, 0, 0, 69, 0, 0],
  ],
  [
    [35, 42, 50, 54, 74, 0, 0, 71, 0, 66],
    [31, 38, 47, 50, 67, 0, 0, 62, 0, 0],
    [38, 45, 54, 57, 66, 0, 69, 74, 0, 0],
    [33, 40, 47, 52, 71, 0, 0, 69, 0, 0],
    [28, 35, 43, 50, 67, 0, 0, 71, 74, 0],
    [35, 42, 50, 54, 78, 0, 74, 71, 0, 0],
    [31, 38, 47, 50, 67, 0, 71, 74, 0, 79],
    [33, 40, 49, 52, 76, 0, 0, 73, 0, 69],
  ],
]
const stitchNotes = [62, 66, 69, 71, 74, 71, 78, 76, 69, 66, 62, 69, 74, 78, 81, 83]
const accents = [1, 0.72, 0.865, 0.716, 0.843, 0.793]

export const defaultVolume = 30

export class MusicBox {
  private orchestra?: Orchestra
  private step = 0
  private next = 0
  private active = false
  private volume = defaultVolume / 100
  private effects = defaultVolume / 100
  private quiet = false
  private district = 0
  private theme = 0
  private stage = 0
  private night = false
  private story = false
  private dialogue = new Dialogue()
  private duck = false

  preloadVoices(language: 0 | 1) {
    if (this.orchestra && this.effects > 0) void this.dialogue.prepare(this.orchestra.ctx, language)
  }
  conversation(language: 0 | 1) {
    this.dialogue.enter(language)
  }
  speak(story?: Story) {
    if (!story) this.dialogue.stop()
    const open = story ? this.dialogue.update(story, this.orchestra, !!this.live && this.effects > 0) : 0
    if (this.duck !== this.dialogue.playing) {
      this.duck = this.dialogue.playing
      this.orchestra?.mix(this.scoreLevel, this.effects, false, this.duck ? 0.075 : 0.316)
    }
    return open
  }

  onStateChange?: () => void

  get state() {
    return this.active ? this.orchestra?.ctx.state : undefined
  }
  get needsGesture() {
    return Boolean(window.AudioContext && this.orchestra?.ctx.state !== 'running')
  }

  setScene(index: number, complete: boolean, scene: 'flight' | 'cover' | 'story') {
    this.story = scene === 'story'
    const cover = scene !== 'flight'
    this.district = cover ? 0 : Math.floor(index / perDistrict)
    this.stage = cover ? 2 : index % perDistrict
    this.night = cover || this.stage >= nightfall || (this.stage === nightfall - 1 && complete)
  }
  balance(music: number, effects: number) {
    this.volume = music
    this.effects = effects
    this.orchestra?.mix(this.scoreLevel, effects)
  }
  private get scoreLevel() {
    return this.volume * (this.quiet ? 0.32 : this.duck ? 0.62 : 1)
  }
  pause(quiet: boolean) {
    if (this.quiet === quiet) return
    this.quiet = quiet
    this.orchestra?.mix(this.scoreLevel, this.effects, false, 0.123)
  }
  preview(channel: 'music' | 'effects') {
    const o = this.live
    if (!o || channel === 'music') return
    o.air(860, 3670, 0, 0.369, 0.044, 0.1)
    o.pluck('harp', 69, 0.028, 0.107, 0.956)
  }
  play(value: boolean, leavingMobile = false) {
    // blur, visibilitychange and pagehide can describe the same departure.
    if (!value && !this.active) return
    if (!value) this.speak()
    if (this.orchestra?.ctx.state === 'closed') {
      this.orchestra = undefined
      this.active = false
      this.next = 0
    }
    if (value && !this.orchestra && window.AudioContext) {
      try {
        const ctx = new AudioContext()
        this.orchestra = new Orchestra(ctx)
        this.orchestra.mix(this.scoreLevel, this.effects, true)
        ctx.onstatechange = () => {
          if (this.orchestra?.ctx === ctx) this.onStateChange?.()
        }
      } catch {
        return
      }
    }
    const o = this.orchestra
    if (!o) return
    // A quick mute or a suspended tab can leave a beat already scheduled.
    // Resume on the same clock, without starting the next beat on top of it.
    if (value && !this.active) this.next = Math.max(this.next, o.ctx.currentTime + 0.042)
    this.active = value
    o.play(value, leavingMobile)
  }
  reconnect() {
    const ctx = this.orchestra?.ctx
    if (!ctx || !this.active) return
    // Keep the original gesture and decoded voices if the OS has left
    // the device running in name only. Never wake a tab that went away.
    const resume = () => {
      if (this.active && this.orchestra?.ctx === ctx) void ctx.resume().catch(() => {})
    }
    if (ctx.state === 'running') void ctx.suspend().then(resume, resume)
    else resume()
  }
  clock() {
    const current = this.orchestra
    if (!current) return
    const start = current.ctx.currentTime
    return () =>
      this.orchestra !== current ||
      (current.ctx.state === 'running' && current.ctx.currentTime > start + 0.02)
  }
  retry() {
    this.speak()
    const o = this.orchestra
    if (o) {
      o.ctx.onstatechange = null
      o.play(false)
      void o.ctx.close().catch(() => {})
      this.orchestra = undefined
      this.active = false
      this.next = 0
    }
  }
  probe() {
    const o = this.live
    if (!o) return
    const bus = this.effects > 0 ? o.sound : o.score
    const started = o.ctx.currentTime
    o.pluck('felt', 74, 0, 0.119, 0.821, -0.12, bus)
    o.pluck('box', 81, 0.212, 0.081, 1.058, 0.12, bus)
    return {
      advanced: () => o.ctx.state === 'running' && o.ctx.currentTime > started + 0.27,
      meter: o.monitorOutput(),
    }
  }
  // Do not queue missed sounds during an interruption or while waiting
  // for permission. Notes are scheduled only while the clock is running.
  private get live() {
    return this.active && this.orchestra?.ctx.state === 'running' ? this.orchestra : undefined
  }

  // The pictures can start on any beat. Keep all pitched sounds on the
  // waltz's clock, even when the player revisits a page in the middle of a bar.
  opening(from: number, to: number) {
    const o = this.live
    if (!o || !this.story) return
    const at = (time: number) => from < time && to >= time
    if (at(1.02)) {
      o.air(348, 1305, 0, 2.45, 0.049, -0.357)
      o.air(962, 432, 0.47, 2.61, 0.037, 0.392)
    }
    // Envelope, two little flutters of felt, three folds and a tug.
    if (at(2.12)) {
      o.air(1340, 5120, 0, 0.162, 0.054, -0.12)
      o.air(4780, 1624, 0.078, 0.236, 0.041, 0.17)
    }
    if (at(2.34) || at(2.51)) o.air(2370, 960, 0, 0.211, 0.032, at(2.34) ? 0.15 : 0.43)
    if (at(3.2) || at(3.395) || at(3.55)) {
      o.air(1410, 5124, 0, 0.196, 0.053, -0.193)
      o.air(4877, 1730, 0.081, 0.254, 0.043, 0.133)
    }
    if (at(4.278)) o.air(548, 2362, 0, 1.617, 0.038, 0.06)
    if (at(4.635)) o.air(3220, 613, 0, 0.295, 0.047, 0.26)
  }

  update(lookAhead = 0.127) {
    const o = this.live
    if (!o) return
    const until = o.ctx.currentTime + lookAhead
    while (this.next <= until) this.scheduleBeat(o)
  }
  private scheduleBeat(o: Orchestra) {
    const time = Math.max(0, this.next - o.ctx.currentTime)
    const bar = Math.floor(this.step / 6) % score.length,
      k = this.step % 6
    const phrase = Math.floor(this.step / (score.length * 6)) % 3
    if (k === 0) this.theme = this.district
    const [bass, fifth, third, high, ...tune] =
      bar >= 8 && bar < 16 ? answers[this.theme][bar - 8] : score[bar]
    const note = (v: Voice, n: number, volume: number, duration: number, pan: number, offset = 0) =>
      o.pluck(v, n, time + offset, volume * accents[k], duration, pan, o.score)
    const tick = this.night ? 0.362 : 0.322
    this.next = o.ctx.currentTime + time + tick * (k % 2 ? 0.978 : 1.022)
    this.step++
    if (this.story) {
      // One felt piano line over a quiet left hand. Keep the existing bar
      // and tempo when entering and leaving the story from the title.
      if (k === 0) {
        note('bass', bass, 0.078, 2.14, -0.085)
        note('felt', third, 0.032, 2.33, -0.21)
      }
      if (k === 2 || k === 4) note('harp', fifth + 12, 0.027, 1.41, -0.109)
      if (tune[k]) note('felt', tune[k], 0.057, 2.28, 0.082)
      return
    }
    if (k === 0) {
      note('bass', bass, 0.094, 2.1, -0.093)
      if (this.stage >= 1) o.bow(third, time, 0.047, 8 * tick, -0.266)
      if (this.stage >= 3) o.bow(high + 12, time + 0.032, 0.023, 7.22 * tick, 0.246)
      if (this.night) o.bow(fifth, time, 0.043, 7.87 * tick, 0.082)
    }
    if (k === 2 || k === 4) {
      note('harp', (k === 2 ? third : high) + 12, 0.037, 1.446, k === 2 ? -0.328 : 0.422)
      note('felt', fifth + 12, 0.032, 1.419, -0.046, 0.029)
    }
    if (this.stage >= 2 && (k === 5 || (k === 1 && bar % 2 === 0)))
      note('harp', k === 1 ? fifth + 12 : third + 12, 0.032, 1.38, 0.29)
    if (this.stage >= 4 && k % 2 === 0)
      o.air(1690, 691, time, 0.121, k === 0 ? 0.025 : 0.014, -0.39, o.score)
    if (this.theme === 1 && this.stage >= 3 && !this.night && bar % 2 === 1 && (k === 3 || k === 5))
      note('felt', (k === 3 ? high : third) + 12, 0.019, 0.857, -0.31)
    if (this.theme === 2 && k === 0 && bar % 2 === 0) {
      o.air(421, 1257, time, 2.117, 0.014, -0.42, o.score)
      o.air(1266, 369, time + 0.959, 1.56, 0.014, 0.438, o.score)
    }
    const melody = tune[k]
    const rest = (phrase === 1 && bar < 4) || (phrase === 2 && bar >= 16)
    if (melody && !rest) {
      note(this.night ? 'glass' : 'felt', melody, 0.046, 2.01, 0.086, 0.009)
      if (k === 0 || (this.night && k === 3))
        note('box', melody + 12, this.night ? 0.016 : 0.011, 2.42, -0.22, 0.037)
    }
    if (this.stage >= 6 && (rest || bar % 4 === 3) && (k === 0 || k === 3 || k === 5))
      note('box', (k === 0 ? high : k === 3 ? third : fifth) + 24, 0.025, 2.67, k === 3 ? -0.52 : 0.52)
  }

  stitch(index: number, pan: number, flip: boolean, blue: boolean) {
    const o = this.live
    if (!o) return
    const n = stitchNotes[index % stitchNotes.length]
    const speed = 0.855 + Math.random() * 0.272
    o.air(756 * speed, 3420 * speed, 0, 0.383 / speed, 0.048, pan)
    o.air(3850 * speed, 754, 0.153, 0.29 * speed, 0.033, pan)
    o.pluck(blue ? 'glass' : 'harp', n, 0.028, 0.107, 1.474, pan)
    o.pluck('felt', n - 12, 0.261, 0.075, 0.335, pan)
    o.pluck('box', n + 12, 0.42, 0.032, 1.427, 0.477)
    if (flip)
      (blue ? [78, 81, 86] : [86, 81, 78]).forEach((note, i) =>
        o.pluck('glass', note, 0.38 + i * 0.082, 0.042, 1.638, pan)
      )
  }
  heart(light: 'blue' | 'gold') {
    const o = this.live
    if (!o) return
    const n = light === 'blue' ? 76 : 74
    o.pluck('box', n, 0.139, 0.032, 0.717, 0.343)
    o.pluck('glass', n + 7, 0.263, 0.034, 1.321, 0.124)
  }
  unfold() {
    const o = this.live
    if (!o) return
    // Two folds of paper, then the same little interval as a wish.
    o.air(1340, 5120, 0, 0.162, 0.064, -0.12)
    o.air(4780, 1624, 0.078, 0.236, 0.046, 0.17)
    o.air(2230, 3890, 0.202, 0.124, 0.033, 0.082)
    o.pluck('felt', 74, 0.199, 0.043, 1.26, -0.085)
    o.pluck('box', 81, 0.316, 0.027, 1.42, 0.12)
  }
  undo() {
    this.live?.air(3470, 433, 0, 0.426, 0.069, -0.31)
    this.live?.pluck('felt', 69, 0, 0.073, 0.43)
    this.live?.pluck('felt', 64, 0.086, 0.055, 0.617)
  }
  miss() {
    this.live?.pluck('bass', 45, 0, 0.071, 0.413)
    this.live?.pluck('felt', 42, 0.087, 0.063, 0.335)
  }
  hint() {
    this.live?.pluck('box', 81, 0, 0.042, 0.86)
    this.live?.pluck('box', 86, 0.145, 0.034, 1.422)
  }
  chime() {
    const o = this.live
    if (!o) return
    const place = levels[this.stage + this.district * perDistrict].id
    const flourish = (pitches: number[], voice: Voice, level = 0.071, time = 0, speed = 0.153) => {
      pitches.forEach((v, i) => o.pluck(voice, v, i * speed + time, level, 2.84, 0.41 * (i % 2 ? 1 : -1)))
    }
    switch (place) {
      case 'venlo':
        flourish([62, 69, 74, 78], 'felt', 0.073)
        break
      case 'mural':
        flourish([74, 78, 81, 86, 81, 78], 'box', 0.043, 0.051, 0.131)
        break
      case 'garden':
      case 'spa':
        for (const [j, n] of [86, 81, 90, 78, 81].entries()) {
          const at = j * 0.185
          o.air(698, 1489, at, 0.289, 0.027, j % 2 ? 0.28 : -0.24)
          o.pluck('glass', n, at + 0.063, 0.047, 1.079, j % 2 ? 0.43 : -0.38)
        }
        break
      case 'cinema':
        flourish([57, 62, 66, 69], 'harp', 0.069, 0, 0.137)
        flourish([78, 81, 78, 74], 'box', 0.037, 0.526, 0.113)
        break
      case 'works':
      case 'crane':
        for (let i = 0; i < 5; i++) {
          o.air(889, 269, i * 0.189, 0.276, 0.067, 0.37)
          o.pluck('bass', i % 2 ? 54 : 50, i * 0.189 + 0.023, 0.043, 0.402, -0.19)
        }
        flourish([69, 74, 76], 'felt', 0.042, 0.453)
        break
      case 'mosque':
        flourish([62, 69, 71, 78, 81], 'harp', 0.05, 0.043, 0.189)
        break
      case 'helios':
        o.pluck('glass', 69, 0.035, 0.071, 2.71, -0.442)
        flourish([74, 81, 86], 'box', 0.046, 0.214, 0.321)
        break
      case 'quay':
      case 'sail':
        o.air(285, 1284, 0.03, 1.832, 0.092, -0.243)
        flourish([66, 69, 74, 76], 'harp', 0.057, 0.211, 0.183)
        break
      case 'swing':
        o.air(363, 1022, 0.022, 1.135, 0.069, 0.48)
        flourish([57, 66, 69, 74], 'felt', 0.065, 0.13)
        break
      case 'malakoff':
        o.pluck('bronze', 54, 0, 0.073, 4.76, 0.36)
        flourish([66, 69, 78], 'box', 0.028, 0.45)
        break
      case 'cocoa':
        flourish([62, 66, 69, 74, 76, 78], 'felt', 0.067, 0.01, 0.115)
        break
      case 'silos':
        flourish([74, 78, 76, 71, 69, 66, 62], 'harp', 0.055, 0, 0.14)
        break
      case 'cranes':
        for (let i = 0; i < 3; i++) flourish([62 + i * 7, 69 + i * 7], 'glass', 0.052, i * 0.39, 0.095)
        break
      case 'market':
        flourish([57, 62, 66, 74], 'harp')
        break
      case 'boat':
        o.horn()
        flourish([69, 74, 78], 'box', 0.044, 0.558)
        break
      case 'martin':
        o.pluck('bronze', 57, 0.041, 0.092, 4.478, -0.28)
        break
      case 'arches':
      case 'severin':
      case 'bridge':
        for (let i = 0; i < 8; i++) {
          const pan = -0.67 + i * 0.202,
            at = i * 0.196
          o.air(1742, 564, at, 0.189, 0.128, pan)
          o.pluck('bass', i % 2 ? 47 : 45, at, 0.062, 0.141, pan)
        }
        flourish([62, 69, 78], 'harp', 0.047, 0.564)
        break
      case 'wheel':
        flourish([66, 69, 74, 78, 81, 86], 'glass', 0.058, 0.032, 0.162)
        break
      case 'tower':
        flourish([74, 81, 86, 93], 'box', 0.053, 0, 0.235)
        break
      case 'skyride':
        o.air(420, 2113, 0.061, 1.47, 0.07, 0.224)
        flourish([78, 76, 74, 69, 74], 'harp', 0.054, 0.073, 0.162)
        break
      case 'rose':
        flourish([62, 69, 74, 81, 86], 'glass', 0.053, 0, 0.13)
        break
      case 'spires':
        o.pluck('bronze', 50, 0.01, 0.101, 5.46, -0.21)
        o.pluck('bronze', 57, 0.861, 0.072, 4.52, 0.23)
        break
      case 'party':
        flourish([62, 66, 69, 71, 74, 78, 81], 'harp', 0.061, 0, 0.154)
        flourish([86, 81, 78, 81, 86], 'glass', 0.047, 0.488, 0.187)
        break
      case 'lantern':
        o.horn()
        flourish([74, 78, 81, 86, 90], 'box', 0.035, 0.922, 0.306)
        flourish([62, 66, 69, 74, 78, 81], 'glass', 0.049, 0.494, 0.225)
        break
      case 'heart':
        o.pluck('bronze', 50, 0.032, 0.087, 6.11)
        flourish([50, 57, 62, 66, 69, 74, 78, 81, 86], 'glass', 0.071)
        flourish([62, 69, 74, 78, 81, 86, 90, 93], 'box', 0.024, 0.176)
    }
  }
}
