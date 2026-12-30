import { DirectionalLight, Group, HemisphereLight, OrthographicCamera, Scene, Vector3 } from 'three'
import { nightfall } from '../game/levels.ts'
import { clamp, mix, tau, type Loom, type Vec } from './loom.ts'
import { discard, piece, type Lighting, type Piece } from './felt.ts'
import { resetWindowColours } from './old-town.ts'
import { resetLandscape } from './riverside.ts'
import { altstadt } from './altstadt.ts'
import { ehrenfeld } from './ehrenfeld.ts'
import { harbour } from './harbour.ts'

type Put = (name: string, model: Loom, slope?: Vec) => Piece
export interface World {
  levels: readonly { id: string }[]
  base: (() => Loom)[]
  // Model, weaving axis, close-up centre, camera (yaw, pitch, span), thread's travel
  landmarks: [model: () => Loom, slope: Vec, centre: Vec, camera: Vec, travel: Vec][]
  tracking?: (index: number, parts: Piece[]) => Vec | undefined
  animate: (put: Put, parts: Piece[]) => (built: number[], t: number) => void
}

const worlds = [altstadt, ehrenfeld, harbour]

export interface Pose {
  target: Vec
  angle: number
  pitch: number
  scale: number
  cx: number
  cy: number
}

export class City {
  readonly scene = new Scene()
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  private sky = new HemisphereLight('#ffe3f6', '#ba849a', 1.72)
  private key = new DirectionalLight('#ffdbab', 2.24)
  private rim = new DirectionalLight('#ff8c56', 2.1)
  private pieces: Piece[] = []
  private background: Piece[] = []

  private root = new Group()
  private animate?: ReturnType<World['animate']>
  private district = -1
  private light: Lighting
  private pose?: Pose
  private built: number[] = []
  private elevation = 0

  constructor(light: Lighting) {
    this.light = light
    this.scene.add(this.sky, this.key, this.rim)
    this.key.position.set(-5.4, 8.5, 4.6)
    this.rim.position.set(1, 4, -6)
    this.key.castShadow = true
    const shadow = this.key.shadow
    shadow.mapSize.set(1536, 1536)
    Object.assign(shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.1, far: 27 })
    shadow.camera.updateProjectionMatrix()
    shadow.normalBias = 0.018
    shadow.bias = -0.00032
    shadow.radius = 3.0
    shadow.intensity = 0.76
  }

  // Keep the live meshes of a single hoop. District changes release all
  // geometry, contact shadows, glow points and materials of the last one.
  select(district: number) {
    if (district === this.district) return false
    discard(this.root)
    this.scene.add(this.root)
    this.district = district
    // All districts use the same tree and window builders. Replaying the
    // opening briefly loads the Old Town, then rebuilds the previous view.
    resetLandscape()
    resetWindowColours()
    const world = worlds[district]
    this.built = world.levels.map(() => 1)
    const put: Put = (name, model, slope) => {
      const part = piece(name, model, this.light, slope)
      this.root.add(part.mesh)
      return part
    }
    this.background = world.base.map((build, i) => put(i ? 'Veedel' : 'Rhein', build())).slice(1)
    this.pieces = world.landmarks.map(([build, axis], i) => put(world.levels[i].id, build(), axis))
    this.animate = world.animate(put, this.pieces)
    return true
  }
  update(stage: number, fill: number, t: number, dt: number, staticPose = false, overview = false) {
    const light = this.light
    const night = stage < 0 || stage >= nightfall || (overview && stage === nightfall - 1)
    const lerp = staticPose ? 1 : 1 - Math.exp(-dt * 3.13)
    light.uDusk.value = mix(light.uDusk.value, night ? 1 : stage === 4 ? 0.51 : 0.11, lerp)
    this.weave(t, light.uDusk.value, (i) => {
      const target = stage < 0 || i < stage ? 1 : i === stage ? fill : 0
      const k = staticPose ? 1 : 1 - Math.exp(-dt * (target > this.built[i] ? 7 : 5.7))
      const next = mix(this.built[i], target, k)
      return Math.abs(next - target) < 0.003 ? target : next
    })
  }
  // The same woven geometry can also be scrubbed in the opening story.
  weave(t: number, dusk: number, amount: (i: number) => number, background = 1) {
    for (const part of this.background) if (part.stitch.value !== background) part.fill(background)
    this.light.uDusk.value = dusk
    this.sky.intensity = 1.89 - dusk * 0.58
    this.sky.color.setRGB(1 - 0.265 * dusk, 0.934 - 0.31 * dusk, 1)
    this.key.intensity = 2.51 - dusk * 0.56
    this.rim.intensity = 1.13 + dusk * 0.856
    this.pieces.forEach((part, i) => {
      this.built[i] = amount(i)
      part.fill(this.built[i])
    })
    this.animate?.(this.built, t)
  }

  view(goal: Pose, w: number, h: number, dt: number, instant = false) {
    const p = (this.pose ??= { ...goal, target: [...goal.target] })
    const k = instant ? 1 : 1 - Math.exp(-dt * 4.5)
    for (const key of ['cx', 'cy', 'scale', 'angle', 'pitch'] as const) p[key] = mix(p[key], goal[key], k)
    for (let i = 0; i < 3; i++) p.target[i] = mix(p.target[i], goal.target[i], k)
    const camera = this.camera
    const [x, y, z] = p.target
    const d = 23 * Math.cos(p.pitch)
    camera.position.set(x + Math.sin(p.angle) * d, y + 23 * Math.sin(p.pitch), z + Math.cos(p.angle) * d)
    camera.lookAt(x, y, z)
    const width = w / p.scale,
      height = h / p.scale
    camera.left = -p.cx * width
    camera.right = (1 - p.cx) * width
    camera.top = p.cy * height
    camera.bottom = (p.cy - 1) * height
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.elevation = p.scale
  }
  projected(i: number, progress: number, w: number, h: number) {
    const world = worlds[this.district]
    const [, , center, , travel] = world.landmarks[i]
    const focus = world.tracking?.(i, this.pieces) ?? (i === 9 ? ([0, -0.4, 4.76] as Vec) : center)
    const v = new Vector3(...focus).addScaledVector(new Vector3(...travel), progress - 0.5)
    v.project(this.camera)
    return { x: ((1 + v.x) * w) / 2, y: ((1 - v.y) * h) / 2 }
  }
  get scale() {
    return this.elevation
  }
}

export function coverView(w: number, h: number, t: number, turn = 0): Pose {
  const stacked = w / h <= 1.04
  const side = Math.min(w * 0.602, h * 1.134)
  const width = stacked ? Math.min(w * 0.936, h * 0.592) : side
  const wide = w / h > 2.05
  return {
    angle: -0.013 + Math.sin((t * tau) / 44) * 0.056 + turn,
    pitch: 0.457 + Math.cos(t * 0.232) * 0.017,
    scale: width / 12.68,
    target: [0, 1.001, 0],
    cx: stacked ? 0.5 : wide ? 0.666 : 0.685,
    cy: stacked ? 0.553 : 0.541,
  }
}

export function levelView(
  district: number,
  i: number,
  w: number,
  h: number,
  t: number,
  overview: boolean
): Pose {
  const [, , c, [angle, pitch, span]] = worlds[district].landmarks[i]
  const phone = w / h <= 1.04
  if (!overview) {
    const s = phone ? Math.min(w / 12.568, h * 0.0345) : Math.min(w / 22.56, h / 11.663)
    const offset = ((c[0] * Math.cos(angle) - c[2] * Math.sin(angle)) * s) / w
    return {
      target: [0, 1.174, 0],
      scale: s,
      angle: angle + 0.039 * Math.sin(t * 0.273),
      pitch: pitch + 0.056,
      cx: phone ? 0.5 : clamp(0.758 - 0.435 * offset, 0.744, 0.836),
      cy: phone ? 0.239 : 0.532,
    }
  }
  const target: Vec = [...c]
  if (i === 9) target[1] = 1.034

  const scale = Math.min(w * 0.96, h * (phone ? 0.65 : 1.04)) / span
  return {
    target,
    scale,
    angle: angle + 0.039 * Math.sin(t * 0.273),
    pitch,
    cx: 0.5,
    cy: i === 9 ? 0.469 : phone ? 0.406 : 0.426,
  }
}
