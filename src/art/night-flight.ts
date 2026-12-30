import { CatmullRomCurve3, Group, Matrix4, OrthographicCamera, Scene, Vector3 } from 'three'
import { piece, type Lighting } from './felt.ts'
import { Loom, V, type Vec, tau, clamp } from './loom.ts'
import { flyer, Yarn } from './flight.ts'
import { levels, masterLevels, perDistrict } from '../game/levels.ts'
import { minimum } from '../game/stitch.ts'

// The path stays above the bridge and outside both spires even when the
// viewer scrubs around the model or the Ferris wheel turns.
const course = new CatmullRomCurve3(
  [
    [-5.347, 3.377, 2.214],
    [-3.772, 3.094, 3.442],
    [-2.723, 2.985, 3.9],
    [-0.828, 2.576, 3.851],
    [0.76, 2.392, 2.992],
    [1.617, 2.691, 1.024],
    [2.216, 3.328, -0.937],
    [4.368, 3.622, -2.576],
    [5.596, 3.663, 0.363],
    [5.381, 2.942, 2.582],
    [4.096, 2.215, 4.412],
    [0.487, 3.489, 5.118],
    [-3.804, 4.322, 4.234],
    [-5.985, 4.538, 1.116],
    [-5.464, 4.791, -3.378],
    [-3.194, 5.291, -5.414],
    [0.619, 4.264, -5.243],
    [3.745, 3.835, -4.254],
    [4.227, 4.632, -2.426],
    [2.583, 5.453, -0.651],
    [0.642, 4.531, 1.557],
    [-2.549, 4.874, 1.527],
    [-5.169, 4.925, 0.679],
  ].map((p) => V(p as Vec)),
  true
)

// Each miniature needs its own clearances. Skim the square and the water
// before climbing above the beacon and the three crane houses.
const circuit = (p: Vec[]) => new CatmullRomCurve3(p.map(V), true)
const routes = [
  course,
  circuit([
    [-5.334, 2.917, 3.567],
    [-3.278, 2.452, 4.418],
    [-0.654, 2.945, 4.672],
    [1.874, 2.943, 3.987],
    [4.12, 2.967, 3.223],
    [5.886, 3.294, 1.453],
    [5.576, 4.41, -2.324],
    [3.482, 4.72, -4.043],
    [0.482, 4.674, -4.73],
    [-3.571, 4.229, -3.767],
    [-5.461, 4.109, -2.133],
    [-4.181, 3.68, -0.112],
    [-1.838, 3.041, 1.017],
    [0.583, 2.787, 1.359],
    [2.491, 3.334, 1.327],
    [2.623, 4.498, -0.414],
    [0.477, 5.326, -0.363],
    [-1.331, 4.743, 1.198],
    [-3.482, 3.392, 2.243],
  ]),
  circuit([
    [-5.261, 3.504, 2.927],
    [-3.233, 2.166, 4.41],
    [-0.714, 1.216, 5.423],
    [2.14, 1.679, 5.063],
    [4.348, 2.814, 3.546],
    [5.711, 3.799, 1.796],
    [5.57, 4.414, -1.471],
    [3.482, 5.09, -3.821],
    [0.682, 5.366, -4.752],
    [-2.888, 4.943, -5.17],
    [-5.128, 4.613, -2.41],
    [-5.327, 4.399, 0.918],
    [-3.93, 4.052, 1.291],
    [-1.531, 3.056, 0.608],
    [1.381, 3.399, 0.343],
    [2.33, 3.618, 1.34],
    [1.379, 3.493, 3.318],
    [-1.364, 3.189, 3.239],
    [-4.432, 4.105, 1.393],
  ]),
]
const loop = (u: number) => ((u % 1) + 1) % 1
const paperWidth = 1.137

export class NightFlight {
  readonly root = new Group()
  private plane: ReturnType<typeof flyer>
  private trail = new Yarn(80)
  private phase = 0.012
  private course = routes[0]
  select(district: number) {
    if (routes[district] === this.course) return
    this.phase = 0.012
    this.position = null
    this.course = routes[district]
  }
  private position: number | null = null
  constructor(scene: Scene, light: Lighting) {
    this.plane = flyer(light)
    this.plane.scale.setScalar(paperWidth)
    this.root.add(this.plane, this.trail.mesh)
    this.root.visible = false
    scene.add(this.root)
  }
  advance() {
    // Just like choosing a destination with a tap, follow the existing path.
    this.position = this.phase + 0.1
  }
  flyTo(x: number, y: number, camera: OrthographicCamera) {
    const course = this.course
    let best = Infinity,
      at = 0
    for (let i = 0; i < 384; i++) {
      const p = course.getPointAt(i / 384).project(camera)
      const d = (p.x - x) ** 2 + (p.y - y) ** 2
      if (d < best) {
        best = d
        at = i / 384
      }
    }
    const distance = loop(at - this.phase)
    this.position = this.phase + distance
  }
  render(dt: number, t: number, reduce: boolean) {
    if (this.position !== null) {
      const offset = this.position - this.phase
      if (reduce || offset < 0.000064) {
        this.phase = loop(this.position)
        this.position = null
      } else {
        this.phase += Math.min(offset, dt * Math.min(0.174, 0.027 + offset * 2.7))
      }
    } else if (!reduce) this.phase = loop(this.phase + dt / 36)
    const course = this.course
    const s = this.phase
    const here = course.getPointAt(loop(s))
    const dx = course.getTangentAt(loop(s))
    const next = course.getTangentAt(loop(s + 0.01))
    const dy = new Vector3().crossVectors(new Vector3(0, 1, 0), dx).normalize()
    const dz = new Vector3().crossVectors(dx, dy)
    const tilt = clamp(dy.dot(next) * 1.13, -0.82, 0.82)
    this.plane.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(dx, dy, dz))
    this.plane.rotateX(tilt + 0.121 * Math.sin(t * 1.95))
    this.plane.position.copy(here)
    const start = this.plane.localToWorld(new Vector3(-0.413, 0, -0.046))
    const points: Vec[] = [start.toArray()]
    for (let k = 1; k <= 20; k++) {
      const d = k / 20
      const pt = course.getPointAt(loop(s - 0.009 - d * 0.051))
      pt.y += d * (-0.549 + 0.185 * Math.sin(t * 3.1 - d * 9.67))
      pt.addScaledVector(dy, 0.128 * d * Math.sin(t * 2.56 - d * 7.9))
      points.push(pt.toArray())
    }
    this.trail.set(points, 0.033, '#fc493b', 43)
  }
}

// One bead per stitch on the shortest route. An arc-length parametrisation keeps them
// evenly spaced at the point and the hollow of the heart.
export function nightHeart(light: Lighting, district = 0, master = false) {
  const count = (master ? masterLevels : levels)
    .slice(district * perDistrict, (district + 1) * perDistrict)
    .reduce((sum, l) => sum + minimum(l.pattern), 0)
  const bead = Math.min(1, 180 / count)
  const l = new Loom()
  const outline: Vec[] = []
  for (let i = 0; i < 120; i++) {
    const a = (tau * i) / 120
    outline.push([
      Math.sin(a) ** 3,
      (13 * Math.cos(a) - 5 * Math.cos(a * 2) - 2 * Math.cos(a * 3) - Math.cos(a * 4)) / 16,
      0,
    ])
  }
  // Tuck the point behind the hoop, leaving space for the end line.
  for (const p of outline) if (p[1] < 0) p[1] *= 0.374
  const curve = new CatmullRomCurve3(outline.map(V), true)
  l.cord(outline, 0.0082, '#ee6d46', 260, true, 4)
  for (let i = 0; i < count; i++) {
    const v = curve.getPointAt(i / count)
    l.ball(v.toArray(), bead * (i % 4 ? 0.012 : 0.017), i % 3 ? '#ffc265' : '#fff2ad', 8, 2)
    if (i % 2 === 0) l.glow(v.toArray(), 0.157, '#ff9048', 0.485 * bead)
  }
  const m = piece('Hätz', l, light).mesh
  m.castShadow = m.receiveShadow = false
  return m
}
