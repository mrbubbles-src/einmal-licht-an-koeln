import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Matrix3,
  Matrix4,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type Vec = [number, number, number]
export type Tint = string | number
export const tau = Math.PI * 2
export const V = (p: Vec) => new Vector3(...p)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
export const unit: Vec = [1, 1, 1]
export const origin: Vec = [0, 0, 0]
export function seed(initial: number) {
  let n = initial
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

const white = new Color()
const up = new Vector3(0, 1, 0)
const cube = new BoxGeometry()
const primitives = new Map<string, BufferGeometry>()
function geometry(key: string, create: () => BufferGeometry) {
  let geo = primitives.get(key)
  if (!geo) {
    geo = create()
    primitives.set(key, geo)
  }
  return geo
}
function frame(at: Vec, turn: Vec | Quaternion, size: Vec) {
  const q = turn instanceof Quaternion ? turn : new Quaternion().setFromEuler(new Euler(...turn))
  return new Matrix4().compose(V(at), q, V(size))
}

export type Patch = { p: Vec; side: Vec; back: Vec; alpha: number }
export type Glow = { pos: Vec; size: number; color: Tint; strength: number }

// Compile a district into one indexed, vertex-coloured mesh. The ornament
// helpers never add a scene node or retain their temporary geometries.
export class Loom {
  private positions: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private surfaces: number[] = []
  private indices: number[] = []
  private root = new Matrix4()
  glows: Glow[] = []
  patches: Patch[] = []
  shade(x: number, z: number, rx: number, rz = rx, alpha = 0.464, y = 0.016) {
    const c = V([x, y, z]).applyMatrix4(this.root)
    const offset = (v: Vec): Vec => V(v).applyMatrix4(this.root).sub(c).toArray()
    this.patches.push({ p: c.toArray(), side: offset([x + rx, y, z]), back: offset([x, y, z + rz]), alpha })
  }

  at(pos: Vec, turn: Vec, draw: () => void, size: Vec = unit) {
    const saved = this.root
    this.root = saved.clone().multiply(frame(pos, turn, size))
    draw()
    this.root = saved
  }
  add(
    g: BufferGeometry,
    color: Tint,
    pos: Vec = origin,
    turn: Vec | Quaternion = origin,
    size: Vec = unit,
    finish = 0
  ) {
    const transform = this.root.clone().multiply(frame(pos, turn, size))
    const normal = new Matrix3().getNormalMatrix(transform)
    const v = new Vector3()
    const { position: p, normal: n } = g.attributes
    const base = this.positions.length / 3
    white.set(color)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(transform)
      this.positions.push(v.x, v.y, v.z)
      v.fromBufferAttribute(n, i).applyNormalMatrix(normal)
      this.normals.push(v.x, v.y, v.z)
      this.colors.push(white.r, white.g, white.b)
      this.surfaces.push(finish)
    }
    const index = g.getIndex()
    const count = index?.count ?? p.count
    for (let i = 0; i < count; i++) this.indices.push(base + (index ? index.getX(i) : i))
  }
  box(pos: Vec, size: Vec, color: Tint, radius = 0, rot: Vec = origin, finish = 0) {
    if (radius) this.add(new RoundedBoxGeometry(...size, 1, radius), color, pos, rot, unit, finish)
    else this.add(cube, color, pos, rot, size, finish)
  }
  ball(pos: Vec, radius: Vec | number, color: Tint, quality = 10, finish = 0, rot: Vec = origin) {
    const size: Vec = typeof radius === 'number' ? [radius, radius, radius] : radius
    const g = geometry(
      's' + quality,
      () => new SphereGeometry(1, quality, Math.max(4, Math.round(quality * 0.67)))
    )
    this.add(g, color, pos, rot, size, finish)
  }
  spool(
    pos: Vec,
    top: number,
    bottom: number,
    height: number,
    color: Tint,
    sides = 12,
    turn: Vec = origin,
    finish = 0
  ) {
    const g = geometry(
      'c' + sides + ':' + top / bottom,
      () => new CylinderGeometry(top / bottom, 1, 1, sides)
    )
    this.add(g, color, pos, turn, [bottom, height, bottom], finish)
  }
  bar(a: Vec, b: Vec, radius: number, color: Tint, sides = 6, finish = 0, tip = 1) {
    const delta = V(b).sub(V(a))
    const length = delta.length()
    if (!length) return
    const q = new Quaternion().setFromUnitVectors(up, delta.normalize())
    const g = geometry('l' + sides + ':' + tip, () => new CylinderGeometry(tip, 1, 1, sides, 1, true))
    this.add(g, color, V(a).lerp(V(b), 0.5).toArray(), q, [radius, length, radius], finish)
  }
  hoop(
    pos: Vec,
    r: number,
    tube: number,
    color: Tint,
    rot: Vec = origin,
    count = 32,
    finish = 0,
    shape: Vec = unit
  ) {
    this.add(new TorusGeometry(r, tube, 7, count), color, pos, rot, shape, finish)
  }
  cord(points: Vec[], r: number, color: Tint, steps = 20, closed = false, finish = 0, radial = 6) {
    const path = new CatmullRomCurve3(points.map(V), closed)
    this.add(new TubeGeometry(path, steps, r, radial, closed), color, origin, origin, unit, finish)
  }
  stitches(a: Vec, b: Vec, count: number, color: Tint, r = 0.012) {
    for (let i = 0; i < count; i++) {
      const point = (t: number): Vec =>
        V(a)
          .lerp(V(b), (i + t) / count)
          .toArray()
      this.bar(point(0.16), point(0.8), r, color, 5)
    }
  }
  patch(vertices: [number, number][], depth: number, color: Tint, z = 0, bevel = 0.015, finish = 0) {
    const path = new Shape()
    path.moveTo(...vertices[0])
    for (const pt of vertices.slice(1)) path.lineTo(...pt)
    path.closePath()
    this.shape(path, depth, color, z, bevel, finish)
  }
  shape(path: Shape, depth: number, color: Tint, z: number, bevel: number, finish = 0) {
    const g = new ExtrudeGeometry(path, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      steps: 1,
      curveSegments: 12,
    })
    this.add(g, color, [0, 0, z - depth / 2], origin, unit, finish)
  }
  glow(pos: Vec, size: number, color: Tint = '#ffae4e', strength = 0.45) {
    this.glows.push({ pos: V(pos).applyMatrix4(this.root).toArray(), size, color, strength })
  }
  build() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute(
      'normal',
      new BufferAttribute(
        Int16Array.from(this.normals, (n) => Math.round(clamp(n, -1, 1) * 32767)),
        3,
        true
      )
    )
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.setAttribute('finish', new Float32BufferAttribute(this.surfaces, 1))
    g.setIndex(this.indices)
    g.computeBoundingBox()
    this.positions = []
    this.colors = []
    this.surfaces = []
    this.indices = []
    this.normals = []
    return g
  }
}

export function star(r: number, count = 5, inner = 0.5): [number, number][] {
  return Array.from({ length: count * 2 }, (_, i) => {
    const a = (i * Math.PI) / count
    const b = i % 2 ? r * inner : r
    return [Math.sin(a) * b, Math.cos(a) * b]
  })
}
