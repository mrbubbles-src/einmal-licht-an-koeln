import { Group, Vector3 } from 'three'
import { piece, type Lighting } from './felt.ts'
import { Loom, smooth, type Vec } from './loom.ts'

// Split the original sheet at every crease, including the mirrored creases
// in the folded corners. A later fold must move *all* layers under a wing.
const length = 1.34,
  width = 0.715
const diagonal = Math.PI / 4,
  leading = diagonal / 2,
  body = Math.atan(0.115)
const creases = [
  0,
  body,
  leading,
  diagonal - body,
  diagonal,
  diagonal + body,
  3 * leading,
  2 * diagonal - body,
  2 * diagonal,
]
const rearCorner = Math.atan(width / length)

function halfSheet(side: number, light: Lighting) {
  // The nose is the common origin of the fold axes.
  const axis = (angle: number) => new Vector3(-Math.cos(angle), side * Math.sin(angle), 0)
  const boundary = (angle: number): [number, number] => {
    const x = Math.min(length, width / Math.tan(angle))
    return [-x, side * Math.min(width, length * Math.tan(angle))]
  }
  const panels = creases.slice(1).map((b, i) => {
    const a = creases[i],
      mid = (a + b) / 2
    const paper = new Loom()
    const vertices: [number, number][] = [[0, 0], boundary(a)]
    if (a < rearCorner && b > rearCorner) vertices.push([-length, side * width])
    vertices.push(boundary(b))
    const color = i === 0 ? '#dca47c' : side > 0 ? '#fff5ce' : '#ffdfaa'
    paper.patch(vertices, 0.0028, color, 0, 0.00048, 4)
    for (const [x, r] of [
      [1.104, 0.016],
      [1.042, 0.0065],
    ]) {
      const lo = x * Math.tan(a),
        hi = Math.min(width, x * Math.tan(b))
      if (hi > lo) paper.bar([-x, side * lo, 0.002], [-x, side * hi, 0.002], r, '#d33f39', 6, 4)
    }
    // Airmail stamp and lines of ink on the outward corners of the letter.
    if (i === 6) {
      for (let j = 0; j < 4; j++) {
        const y = 0.42 + j * 0.052
        paper.bar([-y * 0.16, y * side, 0.003], [-y * 0.36, y * side, 0.003], 0.007, '#b57663', 7, 4)
      }
      if (side === 1) paper.hoop([-0.174, 0.644, 0.004], 0.043, 0.006, '#cd5748')
    }
    const { mesh } = piece('Briefpapier', paper, light)
    mesh.position.x = 0.67
    mesh.castShadow = mesh.receiveShadow = false
    const first = mid > diagonal
    const once = first ? 2 * diagonal - mid : mid
    const second = once > leading
    const outer = (second ? 2 * leading - once : once) > body
    return { mesh, first, second, outer }
  })
  const axes = [0, body, leading, diagonal].map(axis)
  return {
    panels,
    fold(t: number) {
      // The easing is staggered, like fingers folding first one side, then the other.
      const u = t - (side > 0 ? 0 : 0.041)
      const corner = 3.123 * side * smooth((u - 0.015) / 0.268)
      const edge = 3.106 * side * smooth((u - 0.244) / 0.288)
      const keel = -1.426 * side * smooth((t - 0.495) / 0.26)
      const wing = 1.52 * side * smooth((t - 0.585) / 0.398)
      for (const { mesh, first, second, outer } of panels) {
        mesh.quaternion.setFromAxisAngle(axes[0], keel)
        if (outer) mesh.rotateOnAxis(axes[1], wing)
        if (second) mesh.rotateOnAxis(axes[2], edge)
        if (first) mesh.rotateOnAxis(axes[3], corner)
      }
    },
  }
}

export class PaperLetter {
  readonly root = new Group()
  private sides: ReturnType<typeof halfSheet>[]
  constructor(light: Lighting) {
    this.sides = [halfSheet(1, light), halfSheet(-1, light)]
    for (const side of this.sides) for (const { mesh } of side.panels) this.root.add(mesh)
  }
  fold(t: number) {
    for (const side of this.sides) side.fold(t)
  }
  eye(): Vec {
    return this.root.localToWorld(new Vector3(-0.564, 0, 0.026)).toArray()
  }
}
