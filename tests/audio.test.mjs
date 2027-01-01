import { Orchestra } from '../src/game/instruments.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { MusicBox } from '../src/game/music.ts'
import { Story } from '../src/game/story.ts'
import { Playback, mobilePlayback } from '../src/ui/audio.ts'

test('score schedules through throttled timers without duplicates or catch-up bursts', () => {
  const box = new MusicBox()
  const ctx = { currentTime: 0, state: 'running' }
  box.orchestra = { ctx, pluck() {}, bow() {}, air() {} }
  box.active = true
  box.update(1.4)
  assert.ok(box.next > 1.4)
  const beats = box.step
  box.update()
  assert.equal(box.step, beats)
  ctx.currentTime = 1
  box.update(1.4)
  assert.ok(box.next > 2.4)
  ctx.state = 'suspended'
  const before = box.step
  ctx.currentTime = 90
  box.update(1.4)
  assert.equal(box.step, before)
  ctx.state = 'running'
  box.update()
  assert.equal(box.step, before + 1)
})

test('desktop keeps music and dialogue together until freeze, without hidden autoplay', (t) => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const events = new EventTarget()
  globalThis.addEventListener = events.addEventListener.bind(events)
  globalThis.document = Object.assign(new EventTarget(), { hidden: true })
  let tick
  globalThis.window = { AudioContext: class {}, setInterval(fn) { tick = fn }, setTimeout }
  const calls = []
  const music = {
    balance() {}, pause() {}, clock() {},
    play(on) { this.state = on ? 'running' : undefined; calls.push(on) },
    speak() { calls.push('pause dialogue') },
    update(time) { calls.push(time) },
  }
  const playback = new Playback(music, { sound: true, music: 80, effects: 80 }, { popup: new EventTarget(), testStatus() {} })
  playback.sync()
  const visible = (show) => {
    document.hidden = !show
    document.dispatchEvent(new Event('visibilitychange'))
  }
  const story = new Story(true, false)
  let frames = 0
  playback.onBackgroundFrame = (dt) => {
    frames++
    story.advance(dt)
  }
  visible(true)
  events.dispatchEvent(new Event('blur'))
  assert.equal(playback.paused, false)
  visible(false)
  now = 500
  tick()
  assert.equal(frames, 1)
  assert.equal(story.seconds, 0.5)
  document.dispatchEvent(new Event('freeze'))
  visible(true)
  assert.deepEqual(calls, [false, true, 1.4, 1.4, false, true])
})

test('mute fades before releasing the audio session and quick unmute cancels release', async () => {
  const events = new EventTarget()
  globalThis.addEventListener = events.addEventListener.bind(events)
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  globalThis.window = { AudioContext: class {}, setInterval, setTimeout }
  const session = { type: 'auto' }
  Object.defineProperty(navigator, 'audioSession', { configurable: true, value: session })
  const music = {
    balance() {}, pause() {}, clock() {},
    play(on) { this.state = on ? 'running' : undefined },
  }
  const state = { sound: true, music: 80, effects: 80 }
  const playback = new Playback(music, state, { popup: new EventTarget() })
  const settle = () => new Promise(resolve => setTimeout(resolve, 240))
  playback.sync()
  state.sound = false
  playback.sync()
  assert.equal(session.type, 'playback')
  state.sound = true
  playback.sync()
  await settle()
  assert.equal(session.type, 'playback')
  state.sound = false
  playback.sync()
  await settle()
  assert.equal(session.type, 'auto')
})

test('touch phones stop the mix and film together until foregrounded', (t) => {
  const events = new EventTarget()
  globalThis.addEventListener = events.addEventListener.bind(events)
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  globalThis.matchMedia = () => ({ matches: true })
  t.after(() => { delete globalThis.matchMedia })
  globalThis.window = { AudioContext: class {}, setInterval: assert.fail, setTimeout }
  const mix = []
  const music = new MusicBox()
  music.orchestra = {
    ctx: { currentTime: 0, state: 'running' },
    mix() {},
    play(on) { mix.push(on) },
  }
  music.clock = () => undefined
  const stop = t.mock.method(music.dialogue, 'stop')
  const playback = new Playback(music, {
    sound: true, music: 80, effects: 80, panel: 'intro', story: { paused: false },
  }, { popup: new EventTarget(), testStatus() {} })
  playback.onBackgroundFrame = assert.fail
  playback.sync()
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(stop.mock.callCount(), 1)
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  assert.deepEqual(mix, [true, false, true])
})

test('phone browser detection does not depend on CSS hover or pointer mode', () => {
  for (const browser of ['EdgiOS', 'CriOS', 'FxiOS', 'Safari', 'Brave']) {
    assert.equal(mobilePlayback({ userAgent: 'Mozilla/5.0 (iPhone) ' + browser }, false), true)
  }
  assert.equal(mobilePlayback({ platform: 'MacIntel', maxTouchPoints: 5 }, false), true)
  assert.equal(mobilePlayback({ userAgentData: { mobile: true } }, false), true)
  assert.equal(mobilePlayback({ platform: 'MacIntel', maxTouchPoints: 0 }, false), false)
  assert.equal(mobilePlayback({ platform: 'Win32', maxTouchPoints: 10 }, false), false)
})

test('phone blur alone pauses, hidden focus cannot restart and visible focus restores sound', (t) => {
  const events = new EventTarget()
  globalThis.addEventListener = events.addEventListener.bind(events)
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  globalThis.window = { AudioContext: class {}, setInterval: assert.fail, setTimeout }
  t.mock.getter(navigator, 'userAgent', () => 'Mozilla/5.0 (iPhone) Mobile/15E148')
  const music = {
    balance() {}, pause() {}, clock() {},
    play(on) { this.state = on ? 'running' : undefined },
  }
  const playback = new Playback(music, { sound: true, music: 80, effects: 80 }, { popup: new EventTarget(), testStatus() {} })
  playback.sync()
  events.dispatchEvent(new Event('blur'))
  assert.equal(playback.paused, true)
  assert.equal(music.state, undefined)
  events.dispatchEvent(new Event('focus'))
  assert.equal(music.state, 'running')
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  events.dispatchEvent(new Event('focus'))
  assert.equal(music.state, undefined)
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(playback.paused, false)
  assert.equal(music.state, 'running')
})

test('test sound distinguishes a stopped clock, unavailable meter, silence and real samples', () => {
  const events = new EventTarget()
  globalThis.addEventListener = events.addEventListener.bind(events)
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  globalThis.window = { AudioContext: class {}, setTimeout(fn) { fn() } }
  for (const [advanced, signal, expected] of [
    [false, false, 'audioBlocked'], [true, undefined, 'audioClock'],
    [true, false, 'audioSilent'], [true, true, 'audioNotice'],
  ]) {
    let disconnected = false
    let result
    const music = {
      balance() {}, pause() {}, clock() {}, play() {}, state: 'running',
      probe: () => ({ advanced: () => advanced, meter: {
        signal: () => signal, disconnect() { disconnected = true },
      } }),
    }
    const playback = new Playback(music, { sound: true, music: 80, effects: 80 },
      { popup: new EventTarget(), testStatus(id) { result = id } })
    playback.test()
    assert.equal(result, expected)
    assert.equal(disconnected, true)
  }
})

test('phone return retries on the version 19 clock when the device stays busy', (t) => {
  const events = new EventTarget()
  globalThis.addEventListener = events.addEventListener.bind(events)
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  t.mock.getter(navigator, 'userAgent', () => 'Mozilla/5.0 (iPhone) CriOS Mobile/15E148')
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] })
  globalThis.window = { AudioContext: class {}, setTimeout, setInterval: assert.fail }
  let busyUntil = 0, replacements = 0
  const music = {
    balance() {}, pause() {}, retry() { replacements++ },
    get needsGesture() { return this.state !== 'running' },
    clock() { return () => this.state === 'running' },
    play(on) { this.state = !on ? undefined : Date.now() < busyUntil ? 'suspended' : 'running' },
    reconnect() { this.play(true) },
  }
  const playback = new Playback(music, { sound: true, music: 80, effects: 80 },
    { popup: new EventTarget(), testStatus() {}, audioCue() {} })
  playback.sync()
  t.mock.timers.tick(500)
  events.dispatchEvent(new Event('blur'))
  busyUntil = Date.now() + 1250
  events.dispatchEvent(new Event('focus'))
  t.mock.timers.tick(500)
  assert.equal(replacements, 0)
  t.mock.timers.tick(500)
  assert.equal(replacements, 1)
  assert.equal(music.state, 'suspended')
  t.mock.timers.tick(500)
  assert.equal(playback.waitingForInput, true)
  events.dispatchEvent(new Event('focus'))
  assert.equal(music.state, 'running')
  t.mock.timers.tick(500)
  assert.equal(playback.waitingForInput, false)
})

test('mobile exit schedules silence once, and a fast return cancels both clocks', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  globalThis.window = { setTimeout }
  const scheduled = []
  const gain = {
    cancelScheduledValues(time) {
      while (scheduled.length && scheduled.at(-1).time >= time) scheduled.pop()
    },
    setTargetAtTime(value, time, tau) { scheduled.push({ value, time, tau }) },
    setValueAtTime(value, time) { scheduled.push({ value, time }) },
  }
  let suspends = 0
  const ctx = { currentTime: 1, state: 'running', async suspend() { suspends++ } }
  const box = new MusicBox()
  box.orchestra = Object.assign(Object.create(Orchestra.prototype), { ctx, gate: { gain } })
  box.active = true
  box.play(false, true)
  assert.deepEqual(scheduled, [{ value: 0, time: 1, tau: 0.004 }, { value: 0, time: 1.04 }])
  t.mock.timers.tick(20)
  ctx.currentTime = 1.02
  box.play(false, true)
  assert.equal(scheduled.length, 2)
  box.play(true)
  assert.deepEqual(scheduled.at(-1), { value: 1, time: 1.02, tau: 0.018 })
  t.mock.timers.tick(200)
  assert.equal(suspends, 0)
  ctx.currentTime = 2
  box.play(false, true)
  t.mock.timers.tick(35)
  ctx.currentTime = 2.035
  box.play(false, true)
  assert.equal(suspends, 0)
  t.mock.timers.tick(25)
  assert.equal(suspends, 1)
  assert.deepEqual(scheduled.at(-1), { value: 0, time: 2.04 })
})

test('first start requests audio immediately without cancelling gain events', () => {
  const calls = []
  const ctx = { currentTime: 0, state: 'suspended', async resume() { calls.push('resume') } }
  const gain = {
    cancelScheduledValues: assert.fail,
    setTargetAtTime(...args) { calls.push(args) },
  }
  const orchestra = Object.assign(Object.create(Orchestra.prototype), { ctx, gate: { gain } })
  orchestra.play(true)
  assert.deepEqual(calls, ['resume', [1, 0, 0.018]])
})
