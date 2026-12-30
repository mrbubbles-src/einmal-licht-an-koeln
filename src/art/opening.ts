import { Group, Scene, Vector3 } from 'three'
import { snap, lineMesh } from './buttons.ts'
import type { City } from './city.ts'
import { Yarn } from './flight.ts'
import { type Lighting, piece } from './felt.ts'
import { Loom, mix, smooth, seed, star, tau, type Vec } from './loom.ts'
import { PaperLetter } from './paper-letter.ts'
import { lights } from './sky.ts'
import { WishPost } from './wish-post.ts'
import { composition, FamilyStage, type Speaking } from './family-stage.ts'

const between = (t: number, start: number, end: number) => smooth((t - start) / (end - start))
const red = '#f6413c'
const loose = [0.225, 0.347, 0.336, 0.46, 0.623, 0.18, 0.546, 0.496, 0.39, 0.11]

// Tiny felt flecks lift from the edge of the weave, then drift across the sky.
function flurry(light: Lighting) {
  const wool = new Loom()
  const rnd = seed(542)
  for (let i = 0; i < 32; i++) {
    const r = 0.003 + rnd() ** 3 * 0.011
    const x = rnd() - 0.5,
      y = rnd() - 0.5
    wool.at([x, y, 0.046 * rnd()], [0, 0, rnd() * tau], () => {
      if (i % 5 === 0) wool.patch(star(1.47 * r, 4, 0.32), r * 0.3, '#ffec9e', 0, r * 0.08, 4)
      else wool.ball([0, 0, 0], [r * 1.65, r * 0.61, r * 0.53], i % 4 ? '#ffbf74' : '#ff7165', 6, 4)
    })
  }
  return piece('Fasern', wool, light).mesh
}

// Two real buttons and a single seam. This example never uses a game pattern.
function firstStitch(light: Lighting) {
  const group = new Group()
  const r = 0.052,
    d = 0.29
  const pins = [snap(light, 'button', 1), snap(light, 'button', 2)]
  pins.forEach(({ root }, i) => {
    root.position.x = i === 0 ? -d : d
    root.scale.setScalar(r)
    group.add(root)
  })
  const dash = lineMesh(light, { x: -d, y: 0 }, { x: d, y: 0 }, r, { a: 0, b: 1, wind: false }, 0)
  const stitch = new Yarn(36)
  const gold = new Loom()
  for (let i = 0; i < 9; i++) {
    const theta = (i * tau) / 9
    gold.at([Math.cos(theta), Math.sin(theta), 0], [0, 0, theta], () => {
      gold.patch(star(0.145, 4, 0.35), 0.021, '#ffdf83', 0, 0.006, 4)
    })
  }
  const stars = piece('Sternchen', gold, light).mesh
  group.add(dash, stitch.mesh, stars)
  return {
    group,
    set(t: number, seconds: number) {
      const flight = between(t, 4.27, 4.66)
      const glint = between(t, 4.64, 4.83)
      pins[0].halo.visible = flight < 0.96
      pins[1].halo.material.opacity = 0.62 + 0.28 * Math.sin(seconds * 3.4)
      pins[1].root.scale.setScalar(r * (1 + 0.26 * Math.sin(glint * Math.PI)))
      dash.visible = flight < 0.92
      stitch.mesh.visible = flight > 0.012
      if (stitch.mesh.visible) {
        const x = mix(-d, d, flight)
        stitch.set(
          [
            [-d, 0, 0.026],
            [(x - d) / 2, 0.046 * Math.sin(flight * Math.PI), 0.013],
            [x, 0, 0.026],
          ],
          0.008,
          red,
          7
        )
      }
      stars.visible = glint > 0 && glint < 1
      stars.position.set(d, 0, 0.058)
      stars.scale.setScalar((0.039 + 0.096 * glint) * (1 - 0.93 * between(glint, 0.88, 1)))
      stars.rotation.z = glint * 0.65
    },
  }
}

// Coordinates inside the front scene are measured in CSS pixels, with y up.
// All movement is a function of story time, including the paper hinges, so a
// paused frame or a reduced-motion still can be redrawn after rotation.
export class Opening {
  readonly scene = new Scene()
  readonly family: FamilyStage
  private letter: PaperLetter
  private post: WishPost
  private wish: ReturnType<typeof snap>
  private thread = new Yarn(122)
  private wind = [new Yarn(42), new Yarn(48), new Yarn(36)]
  private flecks: ReturnType<typeof flurry>[]
  private demo: ReturnType<typeof firstStitch>

  constructor(light: Lighting) {
    this.family = new FamilyStage(light)
    this.letter = new PaperLetter(light)
    this.post = new WishPost(light)
    this.wish = snap(light, 'heart', 2)
    this.flecks = Array.from({ length: 3 }, () => flurry(light))
    this.demo = firstStitch(light)
    lights(this.scene)
    this.scene.add(
      this.letter.root,
      this.thread.mesh,
      this.post.root,
      this.wish.root,
      ...this.flecks,
      ...this.wind.map((w) => w.mesh),
      this.demo.group
    )
  }

  update(
    t: number,
    seconds: number,
    city: City,
    view: DOMRectReadOnly,
    w: number,
    h: number,
    speaking?: Speaking
  ) {
    const shot = composition(t, seconds, view, h)
    this.family.update(seconds, shot, w, h, speaking)
    const { paperSize: u, subject: cy, middle: cx, push, home, ground } = shot
    const space = Math.max(1, view.height)
    const v = Math.min(space, u * 0.94)
    const at = (x: number, y: number, z = 3): Vec => [cx + x * u, cy + y * v, z]
    const open = between(t, 0.032, 0.768)
    const lower = between(t, 1.81, 2.38)
    const lift = between(t, 3.8, 4.36)
    const cityScale = Math.min(view.width / 14.24, space / 10.64)
    const restored = between(t, 4.31, 4.805)
    const dusk = 0.674 + 0.326 * between(t, 0.01, 0.568) - 0.22 * lower + 0.22 * restored
    const focus = (1 - open) * push + lift * (0.04 + 0.96 * push)
    const target: Vec = [-2.8 * focus, mix(0.72, 1.09 + 0.25 * (1 - open), push), 1.19 * focus]
    const drift = Math.sin(seconds * 0.467)
    const close =
      cy - (lower - lift) * (cy + h * 0.69) + v * (0.011 + 0.044 * lift + 0.009 * Math.sin(seconds * 0.85))
    const place = lower - lift
    const centre = mix(ground + home * 0.72, close, Math.min(1, push + place))
    city.weave(
      seconds,
      dusk,
      (i) => (i === 0 && lift > 0 ? restored : 1 - between(t, 1 + loose[i], 1.33 + loose[i])),
      1 - between(t, 1.49, 1.86)
    )
    city.view(
      {
        target,
        angle:
          -0.275 + 0.45 * open - 0.22 * between(t, 1, 1.98) - 0.19 * lift + (0.076 - 0.032 * lift) * drift,
        pitch: mix(
          0.452,
          0.32 + 0.16 * open + 0.09 * lower - 0.08 * lift + 0.013 * Math.cos(seconds * 0.617),
          push
        ),
        scale: mix(
          home,
          mix(cityScale, Math.min(view.width / 8.04, space / 5.68), focus) *
            (1 + 0.013 * Math.sin(seconds * 0.79)),
          Math.min(1, push + place)
        ),
        cx: cx / w,
        cy: 1 - centre / h,
      },
      w,
      h,
      0,
      true
    )
    city.scene.visible = lower - lift < 0.999
    this.gust(t, seconds, at, u, v)
    this.post.root.visible = seconds > 30.23 && t < 3.02 && this.family.scene.visible
    this.letter.root.visible = this.post.root.visible || t > 1.901
    this.demo.group.visible = t >= 4.03 && t < 4.862
    if (t > 1.901) this.foldAndFly(t, seconds, at, u)
    if (t <= 2.34) this.unravel(t, seconds, at, u, city, w, h)
    if (this.post.root.visible)
      this.post.update(t, seconds, at, u, this.letter, this.family.letter, shot.scale)
    // The same unnumbered heart waits at the top of the first pattern.
    const arrival = between(t, 4.684, 4.84)
    const { root, halo } = this.wish
    root.visible = arrival > 0
    if (root.visible) {
      const roof = new Vector3(-2.565, 2.24, 1.454).project(city.camera)
      const beat = Math.sin(2.42 * seconds)
      const scale = mix((0.412 - 0.107 * shot.tall) * shot.scale, 0.05 * u, push)
      const x = ((roof.x + 1) * w) / 2
      const y = ((roof.y + 1) * h) / 2
      root.position.set(x, y + scale * (1.84 + 0.14 * beat + 1.45 * (1 - arrival)), -0.02 * u)
      root.rotation.z = Math.sin(seconds * 1.6) * 0.073
      root.scale.setScalar(scale * arrival * (1 + 0.048 * beat))
      halo.material.opacity = 0.72 + 0.23 * beat
    }
  }

  private gust(
    t: number,
    seconds: number,
    at: (x: number, y: number, z?: number) => Vec,
    u: number,
    v: number
  ) {
    this.wind.forEach((gust, i) => {
      const progress = (t - 0.963 - i * 0.183) / 0.754
      gust.mesh.visible = progress > 0 && progress < 1
      if (!gust.mesh.visible) return
      const x = mix(-1, 1, progress),
        y = 0.255 - 0.202 * i
      const points: Vec[] = []
      for (let j = 0; j <= 16; j++) {
        const a = j / 16
        points.push(
          at(x + 0.47 * a - 0.239, y + Math.sin(7 * x + 3 * a + seconds * 0.7) * 0.071 + 0.145 * a * a, 5)
        )
      }
      gust.set(points, (0.0016 + 0.0004 * i) * u * Math.sin(progress * Math.PI), '#ffdfaf', 4)
    })
    this.flecks.forEach((mesh, i) => {
      const p = (t - 1.04 - i * 0.24) / 1.52
      mesh.visible = p > 0 && p < 1
      if (!mesh.visible) return
      mesh.position.set(
        ...at(-0.63 + p * 1.5, 0.04 + 0.34 * p + 0.1 * Math.sin(p * 8 + i * 2 + seconds * 0.92), 0)
      )
      mesh.scale.set(u * 0.87 * Math.sin(p * Math.PI), v * 0.622 * Math.sin(p * Math.PI), 1)
      mesh.rotation.z = 0.139 * Math.sin(seconds * 1.17 + i * 1.73)
    })
  }

  private unravel(
    t: number,
    seconds: number,
    at: (x: number, y: number, z?: number) => Vec,
    u: number,
    city: City,
    w: number,
    h: number
  ) {
    const f = between(t, 0.8, 1.7)
    this.thread.mesh.visible = f > 0 && t < 1.844
    if (!this.thread.mesh.visible) return
    const tip = new Vector3(-1.26, 4.96, -1.11).project(city.camera)
    const first: Vec = [((tip.x + 1) * w) / 2, ((tip.y + 1) * h) / 2, 1]
    const start = at(-0.52, 0.17)
    const pull = between(t, 1.18, 1.61),
      sweep = between(t, 1.569, 1.844)
    const path: Vec[] = [
      [mix(first[0], start[0], pull), mix(first[1], start[1], pull), 1],
      at(-0.18, 0.36),
      at(0.055, 0.269),
      at(0.266, 0.347),
      at(0.248, 0.456),
      at(0.156, 0.43),
      at(0.195, 0.307),
      at(0.419, 0.174),
      at(1.37, 0.337),
    ]
    path.forEach((p, i) => {
      p[0] += sweep * w * 1.4
      if (i === 0) return
      p[1] += u * f * 0.023 * Math.sin(1.48 * seconds + i * 0.63)
      p[0] += u * f * 0.02 * Math.sin(1.24 * seconds + i * 0.46)
      p[2] += u * (i < 5 ? -0.012 : 0.012)
    })
    this.thread.set(path, Math.min(5, 0.0058 * u) * Math.min(1, f * 4), red, 17)
  }

  private foldAndFly(t: number, seconds: number, at: (x: number, y: number, z?: number) => Vec, u: number) {
    const fold = between(t, 3.024, 3.722)
    const begin = between(t, 3.871, 4.265)
    const cross = between(t, 4.27, 4.66)
    const takeOff = between(t, 4.68, 4.974)
    const returnHome = between(t, 4.84, 4.896)
    const demoIn = between(t, 4.03, 4.24) * (1 - between(t, 4.838, 4.862))
    const size = u * (0.357 - 0.231 * begin - 0.018 * takeOff - 0.044 * returnHome)
    const plane = this.letter.root
    this.letter.fold(Math.max(0, Math.min(1, (t - 3.024) / 0.698)))
    const breeze = fold * (1 - begin + takeOff)
    const x =
      -0.29 * begin +
      0.58 * cross +
      0.091 * takeOff -
      0.21 * returnHome +
      0.023 * breeze * Math.cos(1.121 * seconds)
    const y =
      0.011 +
      0.027 * Math.sin(seconds * 1.39) +
      0.09 * fold -
      0.306 * begin +
      0.115 * Math.sin(cross * Math.PI) +
      0.333 * takeOff -
      0.249 * returnHome
    const position = at(x, y, 0.097 * u)
    plane.position.set(...position)
    if (t > 2.91 && t < 3.41) {
      const foldByHand = between(t, 2.91, 3.073) - between(t, 3.261, 3.41)
      const finger = this.family.letter
      const x = Math.min(position[0], finger.x - 0.385 * this.family.scale + size * 0.463)
      const y = Math.min(
        mix(position[1], finger.y - this.family.scale * 0.324, 0.66),
        finger.y - 1.339 * this.family.scale
      )
      plane.position.x = mix(position[0], x, foldByHand)
      plane.position.y = mix(position[1], y, foldByHand)
    }
    plane.rotation.set(
      -0.081 - 0.629 * fold - 0.176 * Math.sin(seconds * 1.384) * fold,
      -0.092 - 0.187 * Math.sin(seconds * 1.053),
      -0.064 +
        0.408 * fold +
        0.42 * Math.sin(begin * Math.PI * 2) -
        0.33 * begin +
        0.66 * takeOff -
        0.398 * returnHome +
        0.091 * breeze * Math.sin(seconds * 1.596),
      'ZXY'
    )
    plane.scale.setScalar(Math.max(0.001, size))
    this.thread.mesh.visible = t > 3.448 && t < 4.878
    if (this.thread.mesh.visible) {
      const launch = between(t, 3.448, 3.7)
      const eye = this.letter.eye()
      const origin = at(-0.29, -0.292, 0.04 * u)
      // Let the yarn run from Gran’s fingertips under the wings. The knot
      // tightens at the eyelet before the thread trails behind the plane.
      const finger = this.family.needle
      const tie = between(t, 3.697, 3.796)
      const radius = 0.066 * (1 - tie) + 0.012
      const ribbon: Vec[] = [
        [finger.x, finger.y, 0.027 * u],
        at(0.196, -0.225 + 0.026 * Math.sin(seconds * 2)),
        at(-0.051, -0.224 + 0.022 * Math.sin(seconds * 2.176)),
        [eye[0] - 0.75 * radius * u, eye[1] - 1.74 * radius * u, 0.042 * u],
        [eye[0] - 1.596 * radius * u, eye[1] - 0.42 * radius * u, 0.048 * u],
        [eye[0] - 0.666 * radius * u, eye[1] + 0.355 * radius * u, 0.063 * u],
        [eye[0] - 0.362 * radius * u, eye[1] - 0.624 * radius * u, 0.076 * u],
        eye,
      ]
      const start = between(t, 3.79, 4.117)
      const tail: Vec[] = []
      for (let k = 0; k < 8; k++) {
        const p = k / 7
        const rise = (0.048 + 0.018 * Math.sin(seconds * 2.47 - p * 2.4)) * Math.sin(p * Math.PI)
        const anchorX = mix(origin[0] + u * 0.58 * cross, eye[0], between(t, 4.833, 4.878))
        const entry = mix(anchorX, eye[0], p)
        const offset =
          mix(mix(origin[1], eye[1], between(t, 4.833, 4.878)), eye[1], p) +
          rise * u * (1 - between(t, 4.832, 4.878))
        const x = mix(finger.x, ribbon[k][0], launch)
        const y = mix(finger.y, ribbon[k][1], launch)
        tail.push([
          mix(x, entry, start),
          mix(y, offset, start),
          mix(ribbon[k][2], mix(origin[2], eye[2], p), start),
        ])
      }
      this.thread.set(
        tail,
        Math.max(1.75, u * (0.0058 + 0.0017 * start)) * (1 - between(t, 4.847, 4.878)),
        red,
        11
      )
    }
    if (this.demo.group.visible) {
      this.demo.group.scale.setScalar(Math.max(0.0001, demoIn * u))
      this.demo.group.position.set(...at(0, -0.292, 0.013 * u))
      this.demo.set(t, seconds)
    }
  }
}
