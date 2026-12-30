import { OrthographicCamera, PCFShadowMap, Scene, WebGLRenderer } from 'three'
import { City, coverView, levelView } from './city.ts'
import { createLight, discard } from './felt.ts'
import { Sky, lights } from './sky.ts'
import { flyer, Yarn } from './flight.ts'
import { clamp, smooth, type Vec } from './loom.ts'
import type { Journey } from '../game/session.ts'
import type { Layout } from '../ui/layout.ts'
import { Embroidery, paint, type Aim } from './pattern.ts'

import { NightFlight, nightHeart } from './night-flight.ts'
import { Opening } from './opening.ts'
import type { FamilyStage, Speaking } from './family-stage.ts'

export class Stage {
  readonly renderer: WebGLRenderer
  readonly light = createLight()
  readonly sky = new Sky(this.light)
  readonly city = new City(this.light)
  readonly tour = new NightFlight(this.city.scene, this.light)
  private heart = nightHeart(this.light)
  private heartFor = { district: 0, master: false }
  private duration = 0
  readonly front = new Scene()
  readonly lens = new OrthographicCamera(0, 1, 1, 0, 0.1, 1000)
  readonly plane = flyer(this.light)
  readonly tail = new Yarn(180)
  width = 1
  height = 1
  time = 0
  turn = 0
  zoom = 1
  pitch = 0.461
  private game: Embroidery | null = null
  private opening?: Opening
  stitch(j: Journey, layout: Layout) {
    this.game?.dispose()
    this.game = new Embroidery(this.front, this.light, j, layout)
  }
  clearGame() {
    this.game?.dispose()
    this.game = null
  }
  constructor(canvas: HTMLCanvasElement) {
    const renderer = (this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    }))
    renderer.autoClear = false
    renderer.info.autoReset = false
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = PCFShadowMap
    this.lens.position.z = 500
    lights(this.front)
    this.sky.scene.add(this.heart)
    this.front.add(this.plane, this.tail.mesh)
    this.resize()
  }
  resize() {
    const w = (this.width = window.innerWidth),
      h = (this.height = window.innerHeight)
    const ratio = clamp(Math.sqrt(3100000 / (w * h)), 0.75, Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(w, h, false)
    this.sky.resize(w, h)
    Object.assign(this.lens, { top: h, right: w })
    this.lens.updateProjectionMatrix()
  }
  private hero(t: number) {
    const w = this.width,
      h = this.height,
      phone = w / h <= 1.04
    const s = phone ? Math.min(h * 0.093, w * 0.189) : Math.min(w * 0.075, h * 0.143)
    const x = (phone ? 0.145 : 0.377) * w + Math.sin(t * 0.53) * s * 0.092
    const y = h * (phone ? (h < 680 ? 0.691 : 0.721) : 0.832) + Math.cos(t * 1.487) * s * 0.077
    this.plane.position.set(x, y, 10)
    this.plane.scale.setScalar(s)
    this.plane.rotation.set(
      -0.771 + Math.sin(t * 1.41) * 0.116,
      -0.127,
      0.345 + Math.sin(t * 1.38) * 0.071,
      'ZXY'
    )
    const p = (u: number, v: number, z = 3): Vec => [x + s * u, y + s * v, z]
    const path: Vec[] = [
      p(-x / s - 3, -0.52),
      p(-4.23, -0.183),
      p(-3.216, -0.26),
      p(-2.358, 0.146),
      p(-2.34, 0.511),
      p(-2.677, 0.616),
      p(-2.91, 0.329),
      p(-2.496, -0.071),
      p(-1.419, -0.419 + Math.sin(t * 1.41) * 0.116),
      p(-0.412, -0.19, 7),
    ]
    this.tail.set(
      phone ? [p(-2.1, -0.28), p(-1.39, -0.45), p(-0.412, -0.19, 7)] : path,
      s * 0.025,
      '#fa5345',
      56
    )
  }
  draw(
    dt: number,
    level: number,
    fill: number,
    overview: boolean,
    reduced: boolean,
    instant: boolean,
    journey: Journey,
    aim: Aim,
    postcard = false,
    district = journey.district
  ) {
    const { city, sky, width: w, height: h } = this
    this.light.uLightRadius.value = -1
    city.scene.visible = true
    if (!reduced) this.time += dt
    const t = this.time
    this.light.uTime.value = t
    this.light.uThread.value.set(
      aim.flight?.color ?? paint(journey, Math.max(0, journey.save.route.length - 1))
    )
    if (city.select(district)) {
      instant = true
      this.duration = 0
      this.tour.select(district)
    }
    const pose = level < 0 ? coverView(w, h, t, this.turn) : levelView(district, level, w, h, t, overview)
    if (postcard) {
      pose.cx = 0.5
      pose.cy = 0.472
      pose.angle = this.turn
      pose.pitch = this.pitch
      pose.scale = this.zoom * Math.min(w / 13.66, h / 12.01)
    }
    const progress =
      aim.flight && !aim.flight.undo && !reduced && !overview
        ? fill -
          clamp((0.714 - aim.flight.time) * 2.6) *
            (fill - journey.progressAt(Math.max(0, journey.save.route.length - 1)))
        : fill
    city.update(level, progress, t, dt, instant || reduced, overview)
    this.tour.root.visible = postcard
    if (postcard) this.tour.render(dt, t, reduced)
    const finale = journey.districtEnd && overview
    this.duration = finale ? this.duration + dt : 0
    const master = !!journey.save.master
    if (finale && (this.heartFor.district !== district || this.heartFor.master !== master)) {
      discard(this.heart)
      this.heart = nightHeart(this.light, district, master)
      sky.scene.add(this.heart)
      this.heartFor = { district, master }
    }
    this.heart.visible = finale
    if (finale) {
      const size = Math.min(sky.width * 0.462, sky.height * 0.518)
      const beat = reduced ? 1 : smooth((this.duration - 0.164) * 0.832) * (0.987 + 0.013 * Math.sin(t * 3))
      this.heart.scale.setScalar(Math.max(0.001, size * beat))
      this.heart.position.set(sky.width * 0.5, sky.height * (w / h <= 1.04 ? 0.618 : 0.554), -6)
      this.heart.children[0].visible = beat > 0.695
    }
    city.view(pose, w, h, dt, instant || reduced)
    sky.update(t, level >= 0 && !finale, finale, district)
    this.plane.visible = this.tail.mesh.visible = level < 0 && !postcard
    if (level < 0 && !postcard) this.hero(t)
    if (this.game && level >= 0) {
      this.game.show(!overview)
      this.game.update(journey, aim, t, dt, city.projected(level, fill, w, h), reduced)
    }
    this.present(this.front)
  }

  story(frame: number, view: DOMRectReadOnly, seconds: number, speaking?: Speaking) {
    const opening = (this.opening ??= new Opening(this.light))
    const clock = speaking?.clock ?? seconds
    this.light.uTime.value = clock
    // The lights spread from the first roofs towards the river.
    this.light.uLightRadius.value =
      frame < 0.81
        ? 12 * smooth((frame - 0.104) / 0.706)
        : frame > 4
          ? 1.52 * smooth((frame - 4.586) / 0.22) + 2.45 * smooth((frame - 4.852) / 0.063)
          : -1
    this.light.uThread.value.set('#fa5443')
    this.heart.visible = this.tour.root.visible = false
    this.city.select(0)
    opening.update(frame, seconds, this.city, view, this.width, this.height, speaking)
    this.sky.update(clock, false, false, 0)
    this.present(opening.scene, opening.family)
  }

  private present(foreground: Scene, family?: FamilyStage) {
    const { city, sky, renderer, height: h } = this
    renderer.info.reset()
    renderer.clear()
    this.light.uPixelScale.value = (h / sky.height) * renderer.getPixelRatio()
    renderer.render(sky.scene, sky.camera)
    renderer.clearDepth()
    if (family?.scene.visible) {
      this.light.uPixelScale.value = family.scale * renderer.getPixelRatio()
      renderer.render(family.scene, family.camera)
      renderer.clearDepth()
    }
    this.light.uPixelScale.value = city.scale * renderer.getPixelRatio()
    renderer.render(city.scene, city.camera)
    renderer.clearDepth()
    this.light.uPixelScale.value = renderer.getPixelRatio()
    renderer.render(foreground, this.lens)
  }
}
