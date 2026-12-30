import { DirectionalLight, HemisphereLight, OrthographicCamera, Scene, Vector3 } from 'three'
import { FamilyMember } from './family.ts'
import type { Lighting } from './felt.ts'
import { Kitchen, knitting } from './kitchen.ts'
import { mix, smooth, type Vec } from './loom.ts'

const blend = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
const beat = (t: number, a: number, b: number, c: number, d: number) => blend(t, a, b) - blend(t, c, d)
const nod = (t: number, centre: number) => Math.exp(-(((t - centre) / 0.281) ** 2)) * 0.087

// Dolly in on the city as it comes to life. In portrait, bring the actors
// closer and leave the lower half of the frame for the airborne wishes.
export function composition(t: number, sec: number, view: DOMRectReadOnly, h: number) {
  const height = Math.max(1, view.height)
  const tall = smooth((1.56 - view.width / height) / 0.88)
  // Stay on Mia until she sees the first light, then follow her startled
  // glance down to the cathedral as the wind catches the thread.
  const push = beat(t, 0.785, 1.163, 1.424, 1.923) + beat(t, 3.8, 4.264, 4.838, 4.9)
  const magic = beat(t, 1.49, 2.1, 3.79, 4.26)
  const width = view.width
  // Follow their eyelines with a gentle two-shot, then come back to
  // centre while Mia reads. Portrait framing keeps both faces in sight.
  const gran = beat(sec, 8.48, 12.737, 15.92, 19.614) + beat(sec, 25.05, 29.469, 32.14, 36.961)
  const mia = beat(sec, 17.386, 21.753, 23.72, 27.048) + beat(sec, 34.579, 38.063, 40.561, 42.244)
  const close = (gran + mia) * (1 - tall) * smooth(width / height - 1.071)
  const zoom = 1 + 0.159 * close + 0.027 * Math.sin(sec * 0.496 - 1) + 0.022 * Math.cos(sec * 0.26)
  const scale = Math.min(width / mix(9.12, 6.31, tall), height / mix(6.39, 7.526, tall)) * zoom
  const spacing = mix(2.69, 1.516, tall) + 0.617 * magic * (1 - tall) + 0.052 * Math.sin(sec * 0.466)
  const middle = view.left + width / 2 + scale * close * (mia - gran) * 1.265
  const bottom = h - view.bottom
  const seats = height * Math.min(0.642, 0.366 + 0.134 * tall + magic * tall * 0.079 - 0.124 * close)
  const table = bottom + Math.min(seats, height - scale * 4.169) - height * 0.944 * push
  const angle = 0.328 + 0.012 * Math.sin(sec * 0.418)
  const depth = mix(3.071, 4.822, tall)
  const ground = table + height * 0.944 * push - scale * (depth * Math.sin(angle) - 0.134)
  const home = scale * (0.337 - 0.093 * tall)
  const size = Math.min(width * 0.93, height * 1.52, 1290)
  const prop = 1 - beat(t, 1.794, 2.069, 3.74, 4.15)
  const paperSize = mix(Math.min(width * 0.877, height * 1.027, scale * (4.473 + 0.49 * tall)), size, prop)
  const subject = mix(bottom + height * (0.469 - 0.151 * tall), bottom + height / 2, prop)
  return {
    tall,
    push,
    magic,
    middle,
    scale,
    spacing,
    table,
    depth,
    angle,
    ground,
    home,
    paperSize,
    subject,
  }
}
export type Composition = ReturnType<typeof composition>
export interface Speaking {
  clock: number
  speaker: 'mia' | 'oma'
  open: number
}

export class FamilyStage {
  readonly scene = new Scene()
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 80)
  private mia: FamilyMember
  private gran: FamilyMember
  private props: Kitchen
  private river: ReturnType<typeof knitting>
  private sun = new DirectionalLight('#ffe3bf', 2.08)
  private rim = new DirectionalLight('#ffad69', 2.68)
  readonly letter = new Vector3()
  readonly needle = new Vector3()
  scale = 1
  constructor(light: Lighting) {
    this.mia = new FamilyMember(light, false)
    this.gran = new FamilyMember(light, true)
    this.props = new Kitchen(light)
    this.river = knitting(light)
    this.gran.root.add(this.river)
    this.sun.position.set(-4.3, 6.5, 6.7)
    this.sun.castShadow = true
    const shadow = this.sun.shadow
    Object.assign(shadow.camera, { left: -7, right: 7, bottom: -7, top: 7, near: 0.1, far: 25 })
    shadow.camera.updateProjectionMatrix()
    shadow.mapSize.set(1024, 1024)
    shadow.normalBias = 0.018
    shadow.bias = -0.00023
    this.rim.position.set(0.66, 3.197, -4.88)
    this.scene.add(
      this.mia.root,
      this.gran.root,
      this.props.stage,
      this.sun,
      this.rim,
      new HemisphereLight('#ffe3f0', '#c98eae', 1.72)
    )
  }
  update(sec: number, c: Composition, w: number, h: number, speaking?: Speaking) {
    const { angle, spacing, scale, table, middle, magic, tall, push, depth } = c
    this.scene.visible = push < 0.998
    if (!this.scene.visible) return
    this.scale = scale
    const camera = this.camera
    camera.position.set(0, 20 * Math.sin(angle), 20 * Math.cos(angle))
    camera.lookAt(0, 0, 0)
    camera.left = -middle / scale
    camera.right = (w - middle) / scale
    camera.top = (h - table) / scale
    camera.bottom = -table / scale
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const clock = speaking?.clock ?? sec
    const towards =
      beat(sec, 1.64, 2.47, 6.22, 7.47) +
      beat(sec, 10.72, 11.8, 15.46, 16.53) +
      beat(sec, 19.87, 20.87, 22.26, 23.75) +
      beat(sec, 26.05, 27.34, 32.45, 33.78) +
      beat(sec, 40.46, 40.88, 42.4, 43.68) +
      beat(sec, 65.3, 66.84, 68.58, 69.65) +
      beat(sec, 76.66, 77.7, 78.65, 79.48) +
      beat(sec, 95, 96.9, 98.01, 99.28)
    const startle = beat(sec, 46.04, 46.89, 60.09, 67.43)
    // She closes her eyes to make a wish, then springs up on “Waffel”.
    // Give the paper plane idea and her last call a different rhythm.
    const wish = beat(sec, 38.41, 39.42, 40.89, 41.53)
    const waffle = beat(sec, 41.11, 42.07, 44.55, 46.12)
    const idea = beat(sec, 66.84, 68.53, 73.24, 76.56)
    const cheer = beat(sec, 98.01, 99.22, 102.65, 104.8)
    const joy = waffle + idea + cheer
    const jump = (time: number) =>
      beat(time, 41.13, 42.11, 42.22, 43.38) +
      beat(time, 67.14, 68.28, 68.47, 69.55) +
      beat(time, 99.26, 100.29, 100.6, 101.9)
    const lift = jump(sec)
    const flinch = beat(sec, 46.06, 46.8, 47.07, 48.19)
    const hearts = beat(sec, 58.41, 61.35, 66.4, 69.4)
    const holds = beat(sec, 33.1, 36.4, 52.49, 55.92)
    const reaches = beat(sec, 51, 54.9, 57, 58.99)
    const point =
      beat(sec, 2.9, 5.3, 7.6, 10.54) +
      beat(sec, 21.5, 23.59, 25.04, 26.92) +
      beat(sec, 96.2, 98.52, 100.42, 103.53)
    const show = beat(sec, 11.574, 13.725, 17.536, 19.635)
    const pass = beat(sec, 30.18, 31.9, 35.27, 37.13)
    const read = show + beat(sec, 26.72, 28.17, 33.961, 36.57)
    const knot = beat(sec, 77.45, 79.79, 82.48, 84.82)
    const fold = beat(sec, 68.4, 69.8, 74.9, 77.1)
    const take = beat(sec, 31.68, 34.4, 35.22, 37.211)
    const slide = (1 - (1 - push) ** 1.4) * ((w * 0.59) / scale + 1.26)
    this.props.stage.position.y = -0.746 * push
    this.props.set(
      sec,
      spacing + slide,
      tall,
      (w / scale) * 0.5,
      push,
      depth,
      magic,
      (w / 2 - middle) / scale,
      clock
    )
    const headDown = mix(-0.087, 0.122, tall * magic)
    this.sun.intensity = 2.28 + 0.32 * Math.sin(0.469 * clock)
    this.rim.intensity = 2.28 + 0.54 * Math.sin(0.552 * clock) + 0.7 * startle

    for (const s of [-1, 1]) {
      const child = s === 1
      const doll = child ? this.mia : this.gran
      const eyeContact = child
        ? towards
        : Math.min(1, towards + 0.78 * beat(sec, 0, 1.4, 7.21, 9.37) + 0.765 * holds)
      const activity = child ? point + fold + take : read + knot
      const moving = child ? holds : 0
      const turning = child ? reaches : 0
      const tilt = (0.058 + 0.039 * Math.sin(clock * 0.863)) * s
      const grin = child ? joy + 0.39 * point * (1 - cheer) : 0
      const wave = child ? cheer * (0.5 + 0.5 * Math.sin((sec - 98.1) * 4.06)) : 0
      const close = magic * (1 - tall)
      const rest: Vec = [
        -s * (0.595 - 0.56 * fold + 0.256 * wave),
        0.287 +
          0.174 * activity +
          0.762 * startle +
          0.68 * fold +
          (child ? 0.51 * waffle + 0.72 * cheer + 0.204 * wave : 0),
        0.993 - 0.135 * startle + 0.173 * fold,
      ]
      const reach: Vec = [
        s *
          (0.73 +
            0.681 * activity +
            0.296 * moving +
            0.446 * turning -
            (child ? 0.41 * tall * take : show * (0.309 + 0.171 * tall) + 0.503 * tall * pass)),
        0.251 +
          0.928 * moving +
          0.663 * turning +
          0.589 * activity +
          (child
            ? -0.526 * take + 0.047 * Math.sin(sec * 6) * fold
            : 0.408 * show + (0.362 - 0.127 * tall) * pass) +
          0.395 * magic -
          (child ? 0.377 * tall * fold : 0) -
          0.383 * tall * knot +
          0.087 * Math.sin(sec * 2.628) * activity,
        1.107 - 0.271 * activity + 0.119 * moving,
      ]
      doll.root.position.set(
        -s * (spacing + slide - 0.121 * activity),
        -0.694 * push +
          0.014 * Math.sin(clock * 1.863 + s) +
          (child ? 0.124 * lift - 0.044 * wish + 0.093 * flinch : 0),
        -0.485
      )
      doll.root.rotation.set(0.049 * activity, 0.119 * s, tilt * 0.23 - 0.056 * s * activity)
      doll.act({
        seconds: clock,
        grin,
        wish: child ? wish : 0,
        swing: child ? jump(sec - 0.32) - lift + flinch : 0,
        look:
          0.194 +
          0.333 * eyeContact +
          0.18 * close +
          0.064 * activity +
          (child ? (0.086 - 0.14 * blend(sec, 61.8, 64.35)) * hearts : 0),
        nod:
          headDown -
          0.101 * eyeContact -
          (0.138 - 0.084 * tall) * hearts -
          0.092 * startle +
          0.094 * moving +
          (child ? 0.14 * fold + 0.114 * wish - 0.091 * lift - 0.111 * flinch : 0.067 * show) +
          (child
            ? nod(sec, 4.95) + nod(sec, 7.48) + nod(sec, 26.15) + nod(sec, 66.53)
            : nod(sec, 13.07) + nod(sec, 15.71) + nod(sec, 30.77) + nod(sec, 80.39)),
        tilt:
          tilt -
          0.135 * s * eyeContact +
          0.119 * s * startle +
          0.081 * s * activity +
          (child ? 0.089 * waffle - 0.102 * idea - 0.081 * wave : 0),
        talking: speaking?.speaker === (child ? 'mia' : 'oma') ? speaking.open : 0,
        surprise: startle * (0.921 + 0.079 * Math.cos(sec * 3.23)),
        reach,
        rest,
      })
      if (!child) {
        this.river.visible = show > 0.001
        if (this.river.visible) {
          this.river.position.set(reach[0] - 0.096, reach[1] + 0.118, reach[2] + 0.122)
          this.river.scale.setScalar((1.165 - 0.253 * tall) * show)
          this.river.rotation.set(
            -0.19,
            0.013 + 0.115 * Math.sin(sec * 2),
            -0.187 + 0.076 * Math.sin(sec * 3.1)
          )
        }
        this.needle.set(...reach)
        doll.root.localToWorld(this.needle).project(camera)
        this.needle.set(((this.needle.x + 1) * w) / 2, ((this.needle.y + 1) * h) / 2, 0)
      }
      if (child) {
        this.letter.set(reach[0] + 0.421, reach[1] + 0.154, reach[2] - 0.116)
        doll.root.localToWorld(this.letter).project(camera)
        this.letter.set(((this.letter.x + 1) * w) / 2, ((this.letter.y + 1) * h) / 2, 0)
      }
    }
    // Pass the same envelope from one hand to the other in a single arc.
    if (sec < 35.3) {
      const flight = blend(sec, 32.52, 35.3)
      this.letter.lerp(this.needle.clone().add(new Vector3(-scale * 0.404, scale * 0.082, 0)), 1 - flight)
      this.letter.y += Math.sin(Math.PI * flight) * scale * (0.424 - 0.251 * tall)
    }
  }
}
