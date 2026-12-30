import { Group, Mesh, PlaneGeometry, Scene, ShaderMaterial } from 'three'
import { blue, gold, lineMesh, marker, scarlet, snap, souvenir } from './buttons.ts'
import { clamp, Loom, mix, smooth, star, tau, type Vec } from './loom.ts'
import { discard, piece, type Lighting } from './felt.ts'
import { flyer, Yarn } from './flight.ts'
import { closed, ready } from '../game/stitch.ts'
import type { Journey } from '../game/session.ts'
import type { Layout, XY } from '../ui/layout.ts'

export interface Motion {
  from: number
  to: number
  time: number
  color: string
  undo: boolean
}
export interface Aim {
  over: number
  cursor: XY | null
  tip: number
  tug: XY | null
  flight: Motion | null
  miss: number
  wobble: number
}
function ribbon(a: XY, b: XY, h: number, bow: number, z: number, n: number): Vec {
  const x = b.x - a.x,
    y = a.y - b.y,
    d = Math.hypot(x, y) || 1
  const lift = Math.sin(n * Math.PI) * bow
  return [a.x + x * n - (y / d) * lift, h - a.y + y * n + (x / d) * lift, z + Math.sin(n * Math.PI) * 2]
}

export function paint(journey: Journey, index = journey.save.route.length) {
  return journey.pattern.switches.length ? (journey.states[index].light === 'blue' ? blue : gold) : scarlet
}

export class Embroidery {
  private root = new Group()
  private plane: ReturnType<typeof flyer>
  private pins: ReturnType<typeof snap>[] = []
  private seams: ReturnType<typeof lineMesh>[] = []
  private stitched: Yarn[] = []
  private halo: ReturnType<typeof marker>
  private active = new Yarn(42)
  private ray = new Yarn(45)
  private flare: ReturnType<typeof marker>
  private field: Mesh<PlaneGeometry, ShaderMaterial>
  private lastAngle = 0.34
  private layout: Layout
  private cached = ''
  private night = false
  private heart: ReturnType<typeof souvenir>
  private letter?: ReturnType<typeof souvenir>

  constructor(scene: Scene, light: Lighting, j: Journey, layout: Layout) {
    this.layout = layout
    const { w, h, pins, r } = layout
    this.night = Boolean(j.pattern.switches.length)
    this.field = new Mesh(
      new PlaneGeometry(w, h),
      new ShaderMaterial({
        depthWrite: false,
        transparent: true,
        uniforms: { phone: { value: layout.phone ? 1 : 0 } },
        vertexShader: `varying vec2 v;
        void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;uniform float phone;
        void main(){
          float t=mix(v.x,v.y,phone);
          float fade=1.-smoothstep(mix(.406,.511,phone),mix(.564,.651,phone),t);
          float corner=smoothstep(.72,1.,v.y)*.46;
          gl_FragColor=vec4(.083,.065,.185,max(.62*fade,corner));
        }`,
      })
    )
    this.field.position.set(w / 2, h / 2, -120)
    this.field.renderOrder = -2
    this.root.add(this.field)
    this.heart = souvenir(light, false)
    this.root.add(this.heart)
    if (j.pattern.post) {
      this.letter = souvenir(light, true)
      this.root.add(this.letter)
    }
    this.plane = flyer(light)
    this.halo = marker(light)
    this.active.mesh.visible = false
    this.ray.mesh.visible = false
    this.root.add(this.plane, this.halo, this.active.mesh, this.ray.mesh)
    this.pins = pins.map(({ x, y }, i) => {
      const { post, hearts, switches } = j.pattern
      const type =
        post?.letter === i
          ? 'letter'
          : hearts.includes(i)
            ? 'heart'
            : switches.includes(i)
              ? 'switch'
              : 'button'
      const pin = snap(light, type, i)
      pin.root.position.set(x, h - y, r * 0.82)
      this.root.add(pin.root)
      return pin
    })
    for (const seam of j.pattern.edges) {
      const m = lineMesh(light, pins[seam.a], pins[seam.b], r, seam, h)
      const yarn = new Yarn(40)
      this.root.add(m, yarn.mesh)
      this.seams.push(m)
      this.stitched.push(yarn)
    }
    const l = new Loom()
    l.patch(star(1, 4, 0.34), 0.043, '#fff2b0', 0, 0.044, 2)
    l.glow([0, 0, 0.187], 8, '#ffc156', 0.92)
    this.flare = piece('Funke', l, light).mesh
    this.root.add(this.flare)
    scene.add(this.root)
  }

  dispose() {
    discard(this.root)
  }
  show(value: boolean) {
    this.root.visible = value
  }

  private route(j: Journey, a: Aim, reduced: boolean) {
    const { pins, h, r } = this.layout
    const key =
      j.save.route.join('.') + '|' + (!reduced && a.flight && a.flight.time < 0.415 ? 'fly' : 'rest')
    if (this.cached === key) return
    this.cached = key
    for (let i = 0; i < this.seams.length; i++) {
      this.seams[i].visible = true
      const { a, b } = j.pattern.edges[i]
      const locked =
        (a !== j.current.pin && closed(j.pattern, j.current, a)) ||
        (b !== j.current.pin && closed(j.pattern, j.current, b))
      this.seams[i].material.color.set(locked ? '#605479' : '#ffffff')
      this.stitched[i].mesh.visible = false
    }
    j.save.route.forEach((to, index) => {
      const from = j.states[index].pin
      const edge = j.pattern.edges.findIndex(
        (e) => (e.a === from && e.b === to) || (e.b === from && e.a === to)
      )
      const flying =
        !reduced && index === j.save.route.length - 1 && a.flight && !a.flight.undo && a.flight.time < 0.415
      if (flying) return
      const yarn = this.stitched[edge]
      const path = (n: number) => ribbon(pins[from], pins[to], h, r * 0.066, r * 0.31 + index * 0.077, n)
      yarn.set([path(0), path(0.5), path(1)], r * 0.151, paint(j, index), 17)
      this.seams[edge].visible = false
      yarn.mesh.visible = true
    })
  }
  update(j: Journey, a: Aim, t: number, dt: number, building: XY, reduced: boolean) {
    if (!this.root.visible) return
    this.route(j, a, reduced)
    const { pins, r, h, w } = this.layout
    const { flight: f, tug, over } = a
    const now = j.current.pin
    const { post, hearts } = j.pattern
    const heart = this.heart
    heart.visible = false
    if (this.letter) this.letter.visible = false
    // A lone wish follows the yarn straight into the landmark. Numbered
    // hearts travel to their envelope until the last seam takes it home.
    if (f && !reduced && !f.undo && hearts.includes(f.to) && f.time > 0.31) {
      const q = clamp((f.time - 0.31) / 0.725)
      const scale = Math.sin(Math.PI * q)
      heart.visible = scale > 0.01
      if (post)
        heart.position.set(...ribbon(pins[f.to], pins[post.letter], h, -r * 1.5, r * 4.7, smooth(q)))
      heart.scale.setScalar(r * scale * (post ? 0.94 : 1.25))
      heart.rotation.set(0.27 * scale, 0.44 * Math.sin(tau * q), -0.314 * Math.cos(Math.PI * q))
    }
    const legal = j.options
    const ink = paint(j)
    const flying = f && !tug && f.time < 0.415 && !reduced
    for (const [i, pin] of this.pins.entries()) {
      const target = legal.some((m) => m.to === i)
      const point = i === a.tip,
        hover = i === over
      const pulse = point ? Math.sin(t * 7) : Math.sin(t * 3 + i)
      const scale =
        r * (point ? 1.187 + pulse * 0.053 : hover ? 1.139 : i === now ? 1.038 : target ? 1 : 0.882)
      pin.root.scale.setScalar(scale)
      pin.root.position.x = pins[i].x + (i === a.miss ? a.wobble * r * 0.295 : 0)
      pin.cap.rotation.y = 0.099 * Math.cos(i * 13 + t * 0.454)
      pin.halo.visible = target || i === now || point
      pin.halo.material.color.set(point ? '#fff39c' : target ? '#fff6d8' : ink)
      pin.halo.material.opacity = i === now || point || hover ? 1 : 0.673 + pulse * 0.14
      pin.halo.scale.setScalar(point ? 1.2 + pulse * 0.081 : 1)
      if (pin.knot) pin.knot.visible = closed(j.pattern, j.current, i) && !(flying && i === now)
      if (!target && i !== now) {
        const inviting = hearts.includes(i) || (post?.letter === i && ready(j.pattern, j.current))
        pin.cap.material.color.set(inviting ? '#fff5ee' : '#aa9bbd')
      } else pin.cap.material.color.set('#ffffff')
    }
    const highlight = pins[a.tip >= 0 ? a.tip : now]
    this.halo.position.set(highlight.x, h - highlight.y, r * 0.78)
    this.halo.rotation.z = t * (a.tip >= 0 ? 1.321 : 0.293)
    this.halo.scale.setScalar(r * (a.tip >= 0 ? 1.827 : 1.55))
    this.halo.visible = !flying && !tug
    const pos = pins[now]
    // Look at the actual pointer from the hovering plane, even between
    // buttons. Only keyboard focus deliberately aims at a button's centre.
    const facing = a.cursor ?? (over >= 0 && legal.some((o) => o.to === over) ? pins[over] : null)
    let x = pos.x,
      y = h - pos.y
    let theta = pos.x > this.layout.cx + 0.8 * r ? Math.PI - 0.29 : 0.29
    let tilt = -0.715 + Math.cos(t * 2) * 0.08
    this.active.mesh.visible = false
    // Keep the nose inside the board even on the first and last rows.
    const lift = r * (0.36 + 0.044 * Math.sin(t * 2.013))
    let reach = r * 0.388
    if (flying) {
      const u = smooth(f.time / 0.415)
      const from = pins[f.from],
        to = pins[f.to]
      const path = (n: number) => ribbon(from, to, h, r * (f.undo ? -0.75 : 0.75), r * 1.52, n)
      const end = path(u)
      x = end[0]
      y = end[1]
      theta = Math.atan2(from.y - to.y, to.x - from.x) + Math.cos(u * Math.PI) * 0.301
      tilt += Math.sin(u * Math.PI) * 0.59
      if ((f.undo && u < 0.993) || (!f.undo && u > 0.007)) {
        const lo = f.undo ? 1 : 0
        this.active.set([path(lo), path(mix(lo, u, 0.5)), end], r * 0.151, f.color, 12)
        this.active.mesh.visible = true
      }
    } else if (tug) {
      x = tug.x
      y = h - tug.y
      theta = Math.atan2(pos.y - tug.y, x - pos.x)
      if (Math.hypot(pos.y - tug.y, x - pos.x) > 3) {
        this.active.set(
          [
            [pos.x, h - pos.y, 0],
            [(pos.x + x) / 2, (h - pos.y + y) / 2 - r * 0.44, 2],
            [x, y, r * 1.5],
          ],
          r * 0.151,
          ink,
          12
        )
        this.active.mesh.visible = true
      }
    } else if (facing) {
      const dx = facing.x - pos.x,
        dy = pos.y - lift - facing.y
      const distance = Math.hypot(dx, dy)
      // Settle without spinning when the cursor is right on the fuselage.
      theta = distance > Math.max(6, r * 0.52) ? Math.atan2(dy, dx) : this.lastAngle
      reach = Math.min(distance * 0.25, r * 0.49)
    }
    const turn = Math.atan2(Math.sin(theta - this.lastAngle), Math.cos(theta - this.lastAngle))
    this.lastAngle += turn * (reduced ? 1 : 1 - Math.exp(-dt * 20))
    if (!flying && !tug) {
      const dx = Math.cos(this.lastAngle),
        dy = Math.sin(this.lastAngle)
      x += dx * reach
      y += lift + dy * reach
      if (!reduced) tilt += 0.14 * Math.sin(turn)
      this.active.set(
        [
          [pos.x, h - pos.y, r * 1.37],
          [pos.x - r * (0.52 * dx + 0.23 * dy), h - pos.y + r * (0.3 - 0.52 * dy), r * 1.534],
          [x - r * dx, y - r * dy, r * 2],
        ],
        r * 0.117,
        ink,
        5
      )
      this.active.mesh.visible = true
    }
    this.plane.position.set(x, y, r * 2.911)
    this.plane.rotation.set(tilt, -0.08, this.lastAngle, 'ZXY')
    this.plane.scale.setScalar(r * (this.night ? 2.29 : 2.36))
    // After a stitch, a short loop of the actual thread travels into the
    // building. The endpoint follows the camera and animated Rhine steamer.
    this.ray.mesh.visible = this.flare.visible = false
    if (f && !reduced && !f.undo && f.time > 0.251 && f.time < 1.035) {
      const q = clamp((f.time - 0.251) / 0.784)
      const source = pins[f.to]
      const length = Math.hypot(source.x - building.x, source.y - building.y)
      const path = (n: number) => ribbon(source, building, h, Math.min(length * 0.24, w * 0.13), -8, n)
      const a = smooth(q),
        b = smooth((q - 0.322) * 1.475)
      if (a - b > 0.002) {
        this.ray.set(
          [path(b), path(mix(b, a, 0.33)), path(mix(b, a, 0.66)), path(a)],
          Math.max(0.7, r * 0.071 * (1 - q * 0.471)),
          f.color,
          14
        )
        this.ray.mesh.visible = this.flare.visible = true
        this.flare.position.set(...path(a))
        this.flare.scale.setScalar(r * (0.4 + Math.sin(q * Math.PI) * 0.21))
        this.flare.rotation.z = q * tau
        if (heart.visible && !post) {
          heart.position.set(...path(a))
          heart.position.z = 4.7 * r
        }
        if (this.letter && j.complete) {
          const letter = this.letter
          this.flare.visible = false
          letter.visible = true
          letter.position.set(...path(a))
          letter.position.z = r * 4
          letter.rotation.set(
            0.21 * Math.sin(q * tau),
            0.34 * Math.sin(q * Math.PI),
            -0.25 + 0.51 * Math.cos(q * tau)
          )
          letter.scale.setScalar(r * 1.58 * Math.sin(Math.PI * q))
        }
      }
    }
  }
}
