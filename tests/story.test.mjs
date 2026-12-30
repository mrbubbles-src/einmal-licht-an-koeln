import test from 'node:test'
import assert from 'node:assert/strict'
import { chooseLanguage, lines, words, instructions } from '../src/ui/words.ts'
import { filmFrame, scenes, starts, Story } from '../src/game/story.ts'
import { levels } from '../src/game/levels.ts'
import { places, portraits } from '../src/game/places.ts'
import { wishes } from '../src/ui/wishes.ts'

test('locale follows a German primary language and falls back to English elsewhere', () => {
  for (const tag of [
    'de',
    'de-DE',
    'de-AT',
    'de-CH',
    'de-BE',
    'de-LU',
    'de-IT',
    'DE-ch',
    'de_CH',
    'de-Latn-DE',
  ]) {
    for (const p of [undefined, null, 'auto', 'invalid']) assert.equal(chooseLanguage(p, tag), 'de')
  }
  for (const tag of [
    '',
    'und',
    'en',
    'en-DE',
    'fr-CH',
    'tr-DE',
    'pt-BR',
    'zh-Hans',
    'deu',
    'den',
    'es-ES',
    'nl',
    'deception',
  ])
    assert.equal(chooseLanguage('auto', tag), 'en')
})
test('explicit language choices and supported query values take precedence', () => {
  assert.equal(chooseLanguage('de', 'en-US'), 'de')
  assert.equal(chooseLanguage('en', 'de-DE'), 'en')
  assert.equal(chooseLanguage('en', 'de-DE', 'de'), 'de')
  assert.equal(chooseLanguage('de', 'de', 'en'), 'en')
  assert.equal(chooseLanguage('de', 'es', 'nl'), 'de')
})
test('the film autoplays with enough time to read either language and hear every line', () => {
  const flow = new Story(true, false)
  let full = 0,
    voice = 0
  for (const [i, scene] of scenes.entries()) {
    assert.equal(flow.page, i)
    assert.ok(Math.abs(starts[i] - full) < 1e-8)
    assert.equal(flow.caption, false)
    assert.equal(flow.advance(scene.lead), false)
    assert.ok(flow.caption)
    assert.equal(flow.fading, false)
    const seconds = scene.duration - scene.lead
    assert.ok(seconds >= 6.5)
    for (const text of scene.words) assert.ok(text.length / (seconds - 0.6) <= 6.75, text)
    assert.ok(seconds - scene.length > 2)
    assert.ok(Math.abs(scene.offset - voice) < 1e-8)
    voice += scene.length
    flow.advance(seconds - 0.22)
    assert.equal(flow.fading, !flow.last)
    assert.equal(flow.advance(0.22), flow.last && i === scenes.length - 1)
    full += scene.duration
  }
  assert.ok(full >= 100 && full < 110)
  assert.ok(flow.last)
  const end = flow.seconds,
    frame = flow.frame
  flow.advance(0.25, true)
  assert.equal(flow.seconds, end + 0.25)
  assert.equal(flow.frame, frame)
})
test('an audible conversation keeps complete takes and just a breath between replies', () => {
  for (const reduced of [true, false]) {
    const flow = new Story(true, reduced)
    let wall = 0
    for (const [i, line] of scenes.entries()) {
      assert.equal(flow.page, i)
      flow.advance(line.lead)
      assert.ok(flow.followVoice(line.length))
      assert.ok(flow.caption)
      flow.advance(line.length - 0.057)
      assert.equal(flow.page, i)
      assert.equal(flow.advance(0.057 + line.after), i === scenes.length - 1)
      if (i < scenes.length - 1) assert.equal(flow.page, i + 1)
      wall += line.lead + line.length + line.after
      if (!reduced) {
        assert.ok(Math.abs(flow.seconds - starts[i] - line.duration) < 1e-6)
        assert.ok(Math.abs(flow.ambient - wall) < 1e-6)
      } else assert.equal(flow.ambient, flow.line.still)
      if ([0, 1, 2, 3, 6, 7, 9].includes(i)) assert.ok(line.after + scenes[i + 1].lead < 0.24)
    }
    assert.ok(Math.abs(wall - 58) < 0.001)
  }
})
test('late audio keeps the full sentence and muting restores reading time', () => {
  const flow = new Story(false, false)
  flow.advance(7.5)
  const shot = flow.seconds
  assert.ok(flow.followVoice(flow.line.length))
  assert.ok(Math.abs(shot - flow.seconds) < 1e-6)
  flow.advance(scenes[0].length + scenes[0].after + scenes[1].lead)
  assert.equal(flow.page, 1)
  assert.ok(flow.followVoice(flow.line.length))
  flow.advance(1)
  const pose = flow.seconds
  flow.readSilently()
  flow.advance(4.5)
  assert.equal(flow.page, 1)
  assert.ok(Math.abs(flow.seconds - pose - 4.5) < 1e-6)
})
test('switching voice repeats the sentence without rewinding the camera or losing pause', () => {
  const flow = new Story(false, false)
  flow.advance(starts[7] + scenes[7].lead)
  assert.ok(flow.followVoice(flow.line.length))
  flow.advance(3.9)
  flow.paused = true
  const pose = flow.frame
  flow.retell()
  assert.equal(flow.page, 7)
  assert.equal(flow.speechTime, 0)
  assert.ok(Math.abs(flow.frame - pose) < 1e-8)
  flow.advance(15)
  assert.ok(Math.abs(flow.frame - pose) < 1e-8)
  flow.paused = false
  assert.ok(flow.followVoice(flow.line.length))
  flow.advance(1.11)
  assert.ok(flow.frame > pose)
  flow.advance(flow.line.length + flow.line.after - 1.11 + 0.06)
  assert.equal(flow.page, 8)
  assert.ok(Math.abs(flow.seconds - starts[8] - 0.06) < 1e-6)
})
test('continuous film time survives a frame crossing a change of speaker', () => {
  const flow = new Story(false, false)
  let last = flow.frame,
    seconds = 0
  while (!flow.advance(0.027)) {
    seconds += 0.027
    assert.ok(flow.frame > last)
    assert.ok(Math.abs(flow.seconds - seconds) < 1e-8)
    last = flow.frame
  }
  assert.equal(flow.page, scenes.length - 1)
})
test('pause reveals the current line without seeking, and resume continues the same shot', () => {
  const flow = new Story(true, false)
  flow.advance(1.7)
  const frame = flow.frame
  flow.paused = true
  assert.ok(flow.caption)
  assert.equal(flow.advance(900), false)
  assert.equal(flow.frame, frame)
  flow.paused = false
  flow.advance(1)
  assert.equal(flow.frame, filmFrame(2.7))
  assert.ok(flow.caption)
})
test('reduced motion runs automatically as a series of still frames with complete dialogue', () => {
  const flow = new Story(false, true)
  assert.equal(flow.firstFlight, false)
  assert.equal(flow.paused, false)
  for (const [i, scene] of scenes.entries()) {
    assert.equal(flow.seconds, scene.still)
    assert.equal(flow.frame, filmFrame(scene.still))
    assert.ok(flow.caption)
    flow.advance(scene.duration - 0.1)
    assert.equal(flow.seconds, scene.still)
    assert.equal(flow.frame, filmFrame(scene.still))
    assert.equal(flow.fading, false)
    assert.equal(flow.advance(0.1), i === scenes.length - 1)
  }
})
test('all UI, story, album, level and wish texts have complete German and English pairs', () => {
  const check = (items) => {
    assert.equal(items.length, 2)
    for (const text of items) {
      assert.equal(typeof text, 'string')
      assert.ok(text.trim().length)
      assert.equal(text, text.trim())
      assert.doesNotMatch(text, /undefined|\[object Object\]|�/)
    }
    for (const pattern of [/¥/g, /\d+/g])
      assert.deepEqual(
        items[0].replace(/(\d)\.(\d{3})/g, '$1$2').match(pattern),
        items[1].replace(/(\d),(\d{3})/g, '$1$2').match(pattern)
      )
  }
  for (const [id, pair] of Object.entries(words)) {
    try {
      check(pair)
    } catch (e) {
      throw new Error(id + ' ' + e.message)
    }
  }
  assert.equal(instructions.length, levels.length)
  assert.equal(lines.length, levels.length)
  assert.equal(places.length, levels.length)
  for (const i of instructions) assert.ok(words[i])
  for (const scene of scenes) {
    check(scene.words)
  }
  for (const pair of [...lines, ...portraits]) check(pair)
  for (const [i, level] of levels.entries()) {
    check(level.name)
    check(places[i].headline)
    check(places[i].text)
    const de = wishes(i, 0),
      en = wishes(i, 1)
    assert.equal(de.length, level.pattern.hearts.length)
    assert.equal(en.length, de.length)
    for (const [k, row] of de.entries()) {
      assert.equal(row.sender === 'Oma' ? 'Gran' : row.sender, en[k].sender)
      check([row.text, en[k].text])
    }
  }
})
