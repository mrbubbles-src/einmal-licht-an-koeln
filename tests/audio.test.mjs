import test from 'node:test'
import assert from 'node:assert/strict'
import { MusicBox } from '../src/game/music.ts'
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

test('no hidden autoplay, active music continues until freeze and recovers on return', () => {
  const events = new EventTarget()
  globalThis.addEventListener = events.addEventListener.bind(events)
  globalThis.document = Object.assign(new EventTarget(), { hidden: true })
  globalThis.window = { AudioContext: class {}, setInterval, setTimeout }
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
  visible(true)
  visible(false)
  document.dispatchEvent(new Event('freeze'))
  visible(true)
  assert.deepEqual(calls, [false, true, 'pause dialogue', 1.4, false, true])
})
