import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Color, Vector3 } from 'three'
import { City } from '../src/art/city.ts'
import { Opening } from '../src/art/opening.ts'
import { filmFrame, scenes, Story } from '../src/game/story.ts'

// Real geometry and camera, without a WebGL surface or an audio device.
const light = { uDusk: { value: 1 }, uThread: { value: new Color() } }
const film = new Opening(light)
const city = new City(light)
city.select(0)
const bounds = (mesh) => new Box3().setFromObject(mesh, true)
const clear = (a, b) => a.max.x < b.min.x || a.min.x > b.max.x || a.max.y < b.min.y || a.min.y > b.max.y

for (const [w, h, top, height] of [
  [320, 460, 55, 219],
  [390, 844, 62, 555],
  [448, 280, 11, 258],
  [1440, 900, 66, 582],
  [2560, 1440, 85, 1103],
]) {
  const view = { left: 0, top, height, bottom: top + height, width: w }
  test(`opening ${w}×${h} · separate hearts, letter, pocket and camera planes`, () => {
    const flow = new Story(true, false)
    const update = () => film.update(flow.frame, flow.seconds, city, view, w, h)
    const fits = (box) => {
      assert.ok(
        box.min.x >= 0 && box.max.x <= w && box.min.y >= h - view.bottom && box.max.y <= h - top,
        'outside picture at ' + flow.frame
      )
      assert.ok(box.min.z > -500 && box.max.z < 499.9, 'clipped at ' + flow.frame)
    }
    flow.advance(57)
    let spread = 0
    let ended = false
    while (!ended) {
      ended = flow.advance(1 / 30)
      if (flow.frame < 2.209 || (flow.frame > 3.8 && flow.frame < 4.68)) continue
      update()
      const page = bounds(film.letter.root)
      if (flow.frame >= 2.7 && flow.frame < 3.8) fits(page)
      if (film.wish.root.visible) {
        const pin = bounds(film.wish.root)
        fits(pin)
        assert.ok(clear(pin, page))
      }
      if (!film.post.root.visible) continue
      const mail = bounds(film.post.envelope)
      const hearts = film.post.hearts.filter((heart) => heart.visible).map(bounds)
      const reading = flow.seconds >= 61.6 && flow.seconds < 65.6
      if (reading) {
        assert.equal(hearts.length, 5)
        fits(mail)
        spread++
      }
      for (const [i, heart] of hearts.entries()) {
        assert.ok(
          !heart.intersectsBox(mail) && !heart.intersectsBox(page),
          'heart intersects letter at ' + flow.frame
        )
        for (const other of hearts.slice(0, i))
          assert.ok(clear(heart, other), 'overlapping hearts at ' + flow.frame)
        if (reading) {
          fits(heart)
          assert.ok(clear(heart, mail), 'heart touches the flap at ' + flow.frame)
        }
      }
    }
    assert.ok(spread >= 119)
  })
}

// A phone can lose a large slice of its height to browser chrome. Project
// the moving puppets' eyes and lips, not just their resting positions.
for (const [w, h, top] of [
  [320, 460, 160],
  [390, 844, 203],
  [393, 614, 192],
  [568, 320, 108],
  [768, 1024, 256],
  [1440, 900, 194],
]) {
  test(`opening ${w}×${h} · faces clear of envelope, wishes and wings`, () => {
    const view = { left: 0, top, height: h - top, width: w, bottom: h }
    const project = (actor, x, y, z) => {
      const v = actor.localToWorld(new Vector3(x, y, z)).project(film.family.camera)
      return new Vector3(((v.x + 1) * w) / 2, ((v.y + 1) * h) / 2, 0)
    }
    for (let k = 0; k <= 1048; k++) {
      const time = k / 10
      const t = filmFrame(time)
      film.update(t, time, city, view, w, h)
      if (!film.family.scene.visible) continue
      const props = []
      if (film.post.root.visible) {
        props.push(bounds(film.post.envelope))
        props.push(...film.post.hearts.filter((x) => x.visible).map(bounds))
      }
      if (film.letter.root.visible && t > 2.7) props.push(bounds(film.letter.root))
      if (film.wish.root.visible) props.push(bounds(film.wish.root))
      for (const doll of [film.family.mia, film.family.gran]) {
        const face = new Box3()
          .setFromPoints([
            project(doll.head, -0.384, -0.086, 0.86),
            project(doll.head, 0.384, -0.086, 0.86),
            project(doll.head, 0, -0.409, 0.839),
          ])
          .expandByScalar(0.128 * film.family.scale)
        for (const item of props) assert.ok(clear(item, face), `${doll.root.name} at ${time}s`)
        if (t < 0 || (t > 1.92 && t < 3.82) || t > 4.904) {
          assert.ok(face.min.x >= 0 && face.max.x <= w && face.min.y > 0 && face.max.y < h - top)
        }
      }
    }
  })
}

test('every caption has moving scenery while manual pause freezes the same geometry', () => {
  const flow = new Story(false, false)
  const view = { left: 0, top: 60, height: 570, bottom: 630, width: 1280 }
  const matrix = () => {
    film.update(flow.frame, flow.seconds, city, view, 1280, 800)
    const actor =
      flow.page === 6
        ? film.post.envelope
        : flow.page === 7 || flow.page === 8
          ? film.letter.root
          : flow.page < 5
            ? film.family.mia.head
            : city.camera
    actor.updateMatrixWorld()
    return actor.matrixWorld.toArray()
  }
  for (const scene of scenes) {
    flow.advance(scene.lead + 0.01)
    assert.ok(flow.caption)
    let first = matrix()
    for (let i = 0; i < 5; i++) {
      flow.advance(1)
      const next = matrix()
      assert.notDeepEqual(next, first)
      first = next
    }
    flow.paused = true
    flow.advance(2)
    assert.deepEqual(matrix(), first)
    flow.paused = false
    flow.advance(scene.duration - scene.lead - 5.01)
  }
})
