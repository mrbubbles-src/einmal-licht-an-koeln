import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from 'three'
import { Loom, type Vec, tau, V, origin } from './loom.ts'
import { piece, type Lighting } from './felt.ts'

function fold(l: Loom, points: Vec[], color: string) {
  const pos = points.flat()
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setIndex([0, 1, 2])
  geo.computeVertexNormals()
  l.add(geo, color, origin, origin, [1, 1, 1], 4)
  geo.setIndex([2, 1, 0])
  geo.computeVertexNormals()
  l.add(geo, color, origin, origin, [1, 1, 1], 4)
}

export function flyer(light: Lighting) {
  const l = new Loom()
  const tip: Vec = [0.69, 0, 0.03],
    keel: Vec = [-0.499, 0, -0.17]
  for (const s of [-1, 1]) {
    const inner: Vec = [-0.406, s * 0.033, 0.031],
      tail: Vec = [-0.6, s * 0.541, 0.066]
    const across = (t: number, p: Vec): Vec => V(p).lerp(V(tip), t).toArray()
    fold(l, [tip, inner, keel], s < 0 ? '#ca9163' : '#aa6a50')
    fold(l, [tip, tail, inner], s > 0 ? '#fff5ce' : '#ffdea2')
    const stripe: Vec = across(0.163, tail)
    const end: Vec = across(0.163, inner)
    l.bar(stripe, end, 0.018, '#d24939', 6, 4)
    l.bar(across(0.218, tail), across(0.218, inner), 0.007, '#ce4535', 6, 4)
    l.bar(tip, tail, 0.006, '#fffada', 6, 4)
    l.bar(tip, inner, 0.006, '#fffae5', 5, 4)
    l.bar(tail, inner, 0.007, '#fff3c8', 5, 4)
  }
  l.hoop([-0.478, 0, -0.04], 0.047, 0.019, '#cd3938', [Math.PI / 2, 0, 0], 14, 4)
  const { mesh } = piece('Papierflieger', l, light)
  mesh.castShadow = mesh.receiveShadow = false
  return mesh
}

// A swept, three-ply cord. Reuse its buffers, including during dragging.
// Orthographic screen layers look down -Z, so one transverse vector can
// always lie in the XY plane.
export class Yarn {
  readonly mesh: Mesh<BufferGeometry, MeshLambertMaterial>
  private readonly steps: number
  private readonly sides = 12
  private readonly pos: Float32BufferAttribute
  private readonly norm: Float32BufferAttribute
  private readonly colors: Float32BufferAttribute
  constructor(steps = 64) {
    this.steps = steps
    const count = (steps + 1) * this.sides
    this.pos = new Float32BufferAttribute(new Float32Array(count * 3), 3)
    this.norm = new Float32BufferAttribute(new Float32Array(count * 3), 3)
    this.colors = new Float32BufferAttribute(new Float32Array(count * 3), 3)
    const g = new BufferGeometry()
    const index: number[] = []
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < this.sides; j++) {
        const a = i * this.sides + j,
          b = i * this.sides + ((j + 1) % this.sides)
        index.push(a, b, a + this.sides, b, b + this.sides, a + this.sides)
      }
    }
    g.setIndex(index)
    g.setAttribute('position', this.pos)
    g.setAttribute('normal', this.norm)
    g.setAttribute('color', this.colors)
    this.mesh = new Mesh(g, new MeshLambertMaterial({ vertexColors: true }))
    this.mesh.frustumCulled = false
  }
  set(points: Vec[], radius: number, tint: string, twists = 10) {
    const curve = new CatmullRomCurve3(points.map(V))
    const col = new Color(tint)
    const { steps, sides } = this
    const path = curve.getPoints(steps)
    const tangent = new Vector3(),
      right = new Vector3(),
      other = new Vector3()
    for (let i = 0; i <= steps; i++) {
      const p = path[i]
      tangent.subVectors(path[Math.min(i + 1, steps)], path[Math.max(0, i - 1)]).normalize()
      right.set(-tangent.y, tangent.x, 0).normalize()
      other.crossVectors(tangent, right)
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * tau,
          k = i * sides + j
        const wave = a * 3 + (i / steps) * tau * twists,
          amp = Math.cos(wave)
        const r = radius * (1 + amp * 0.061)
        const offset = a + Math.sin(wave) * 0.19
        const c = Math.cos(a),
          s = Math.sin(a),
          cn = Math.cos(offset),
          sn = Math.sin(offset)
        this.pos.setXYZ(
          k,
          p.x + r * (right.x * c + other.x * s),
          p.y + r * (right.y * c + other.y * s),
          p.z + r * other.z * s
        )
        this.norm.setXYZ(k, right.x * cn + other.x * sn, right.y * cn + other.y * sn, other.z * sn)
        const b = 1 + 0.184 * amp
        this.colors.setXYZ(k, col.r * b, col.g * b, col.b * b)
      }
    }
    this.pos.needsUpdate = this.norm.needsUpdate = this.colors.needsUpdate = true
  }
  color(tint: string) {
    this.mesh.material.color.set(tint)
  }
  dispose() {
    this.mesh.removeFromParent()
    this.mesh.material.dispose()
    this.mesh.geometry.dispose()
  }
}
