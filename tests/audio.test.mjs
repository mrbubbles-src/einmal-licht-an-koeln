import test from 'node:test'
import assert from 'node:assert/strict'
import { MusicBox } from '../src/game/music.ts'
import { Story } from '../src/game/story.ts'
import { Playback } from '../src/ui/audio.ts'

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
