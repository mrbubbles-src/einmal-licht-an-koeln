import { Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three'
import { piece, type Lighting } from './felt.ts'
import { Loom, type Vec, star, origin, tau } from './loom.ts'
import type { Seam } from '../game/stitch.ts'
import type { XY } from '../ui/layout.ts'

export const gold = '#ffbc42',
  blue = '#6ddff8',
  scarlet = '#fa4a49'
const plum = '#482a48'
const horizontal: Vec = [Math.PI / 2, 0, 0]

function feltHeart(l: Loom) {
  const outline: [number, number][] = []
  for (let k = 0; k < 36; k++) {
    const a = (k * tau) / 36
    outline.push([
      0.746 * Math.sin(a) ** 3,
      0.07 + 0.044 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
    ])
  }
  l.patch(outline, 0.079, '#9b2743', 0.225, 0.039)
  l.patch(outline, 0.035, '#c82446', 0.311, 0.018, 4)
  l.ball([-0.379, 0.348, 0.348], [0.083, 0.062, 0.025], '#ffbfa1', 7, 4)
}
function envelope(l: Loom) {
  l.box([0, 0, 0.286], [1.271, 0.859, 0.094], '#fff4c9', 0.075, origin, 4)
  for (const s of [-1, 1]) {
    l.bar([0, -0.116, 0.343], [s * 0.574, 0.321, 0.343], 0.049, plum)
    l.bar([s * 0.133, -0.031, 0.343], [s * 0.573, -0.341, 0.343], 0.032, '#b57658')
  }
  l.spool([0, -0.093, 0.372], 0.128, 0.128, 0.071, '#e73845', 16, horizontal)
}

export function souvenir(light: Lighting, letter: boolean) {
  const shape = new Loom()
  if (letter) envelope(shape)
  else feltHeart(shape)
  const item = piece(letter ? 'Brief' : 'Wunsch', shape, light).mesh
  item.castShadow = item.receiveShadow = item.visible = false
  return item
}

export type Design = 'button' | 'switch' | 'heart' | 'letter'
export function snap(light: Lighting, design: Design, i: number) {
  const special = design === 'switch'
  const isPost = design === 'heart' || design === 'letter'
  const l = new Loom()
  // Round button with moulded rim and four sewn-through holes.
  l.spool([0, 0, -0.237], 1.082, 1.008, 0.224, '#33213f', 36, horizontal)
  l.spool([0, 0, -0.034], 1, 0.989, 0.27, special ? '#bf8560' : '#c77d57', 36, horizontal)
  l.spool([0, 0, 0.088], 0.944, 0.993, 0.17, special ? '#ffe9b0' : '#ffeba9', 36, horizontal, 4)
  l.hoop(
    [0, 0, 0.171],
    0.883,
    0.118,
    special ? '#ffa543' : design === 'heart' ? '#ff785f' : design === 'letter' ? '#54e2cc' : '#fff4d1',
    origin,
    40,
    4
  )
  l.hoop([0, 0, 0.174], 0.709, 0.041, '#d49166', origin, 36)
  if (design === 'heart') {
    // Raised felt heart on the face. The cream border stays visible
    // even when a button is not a legal destination on this particular turn.
    feltHeart(l)
  } else if (design === 'letter') {
    l.spool([0, 0, 0.204], 0.85, 0.85, 0.069, '#125864', 32, horizontal, 4)
    envelope(l)
  } else if (special) {
    // The two halves also carry their own symbol for monochrome viewing.
    for (const s of [-1, 1]) {
      const points: [number, number][] = []
      for (let j = 0; j <= 16; j++) {
        const a = (Math.PI * j) / 16
        points.push([0.896 * s * Math.sin(a), 0.896 * Math.cos(a)])
      }
      l.patch(points, 0.07, s < 0 ? gold : blue, 0.245, 0.01, 4)
    }
    l.at([-0.372, 0.033, 0.325], origin, () => l.patch(star(0.315), 0.04, plum, 0, 0.019))
    crescent(l, [0.35, -0.017, 0.334], 0.319, plum)
  } else {
    for (const x of [-0.271, 0.271])
      for (const y of [-0.25, 0.25]) {
        l.spool([x, y, 0.18], 0.157, 0.159, 0.059, '#65364a', 12, horizontal)
        l.ball([x, y, 0.205], [0.102, 0.1, 0.036], plum, 7)
      }
    for (const s of [-1, 1]) {
      const path: Vec[] = [
        [-0.264, -s * 0.25, 0.217],
        [0, 0, 0.355 + s * 0.049],
        [0.264, s * 0.25, 0.217],
      ]
      l.cord(path, 0.069, s === 1 ? '#e34236' : '#f8624e', 8)
    }
  }
  const cap = piece('Knopf', l, light).mesh
  cap.castShadow = cap.receiveShadow = false
  cap.rotation.z = isPost ? 0 : special ? -0.132 : Math.sin(i * 12.23) * 0.677
  const halo = new Mesh(
    new RingGeometry(1.159, 1.269, 56),
    new MeshBasicMaterial({ color: '#fff5cc', transparent: true, opacity: 0.8, depthWrite: false })
  )
  const root = new Group()
  halo.position.z = -0.42
  root.add(cap, halo)
  let knot: typeof cap | undefined
  if (design === 'heart') {
    const seal = new Loom()
    seal.spool([0, 0, 0.425], 0.946, 0.961, 0.096, '#63394d', 28, horizontal)
    seal.hoop([0, 0, 0.468], 0.873, 0.07, '#e09979', origin, 26)
    const thread = '#ffdb91'
    const check: Vec[] = [
      [-0.42, 0.022, 0.544],
      [-0.098, -0.289, 0.56],
      [0.456, 0.365, 0.556],
    ]
    for (let k = 0; k < 2; k++) seal.bar(check[k], check[k + 1], 0.11, thread, 8, 4)
    for (const point of check) seal.ball(point, 0.11, thread, 7, 4)
    knot = piece('Knoten', seal, light).mesh
    knot.visible = knot.castShadow = knot.receiveShadow = false
    root.add(knot)
  }
  return { root, halo, cap, knot }
}
function crescent(l: Loom, at: Vec, r: number, tint: string) {
  const pts: [number, number][] = []
  for (let i = 0; i < 20; i++) {
    const a = 1.22 + (i * (tau - 2.44)) / 19
    pts.push([r * Math.cos(a), r * Math.sin(a)])
  }
  for (let i = 0; i < 14; i++) {
    const a = 4.318 - i * (2.348 / 13)
    pts.push([r * (0.732 + Math.cos(a)), r * Math.sin(a)])
  }
  l.at(at, [0, 0, 0.217], () => l.patch(pts, 0.03, tint, 0, 0.006, 4))
}
export function lineMesh(light: Lighting, a: XY, b: XY, r: number, seam: Seam, h: number) {
  const size = Math.hypot(a.x - b.x, a.y - b.y)
  const l = new Loom()
  const tone = seam.light === 'gold' ? gold : seam.light === 'blue' ? blue : '#fff0cc'
  const start = r * 1.1,
    end = size - r * 1.1
  const count = Math.max(2, Math.round((end - start) / (0.623 * r)))
  const length = (end - start) / count
  for (let i = 0; i < count; i++) {
    const x = start + (i + 0.5) * length
    l.box([x, -r * 0.029, -0.076 * r], [length * 0.84, r * 0.219, 0.058 * r], plum, r * 0.032)
    l.box([x, 0, 0.016 * r], [length * 0.721, r * 0.142, 0.084 * r], tone, r * 0.04, origin, 4)
  }
  if (seam.wind) {
    l.at(
      [size / 2, 0, 0.14 * r],
      origin,
      () => {
        l.patch(
          [
            [-0.281, -0.441],
            [0.324, 0],
            [-0.281, 0.441],
            [-0.124, 0],
          ],
          0.03,
          plum,
          0,
          0.032
        )
        l.patch(
          [
            [-0.224, -0.313],
            [0.216, 0],
            [-0.224, 0.313],
            [-0.118, 0],
          ],
          0.03,
          '#fff5cd',
          0.073,
          0.022,
          4
        )
      },
      [r, r, r]
    )
  } else if (seam.light) {
    const phi = Math.atan2(a.y - b.y, b.x - a.x)
    const sr = Math.min(r, (end - start) * 0.912)
    l.at(
      [size / 2, 0, 0.158 * r],
      [0, 0, -phi],
      () => {
        l.spool(origin, 0.457, 0.458, 0.106, plum, 20, horizontal)
        if (seam.light === 'gold') l.patch(star(0.356), 0.048, tone, 0.081, 0.017, 4)
        else crescent(l, [0, 0, 0.111], 0.303, tone)
      },
      [sr, sr, sr]
    )
  }
  const m = piece('Naht', l, light).mesh
  m.castShadow = m.receiveShadow = false
  m.position.set(a.x, h - a.y, 0)
  m.rotation.z = Math.atan2(a.y - b.y, b.x - a.x)
  return m
}

export function marker(light: Lighting) {
  const l = new Loom()
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      b = a + 0.197
    l.bar([Math.cos(a), Math.sin(a), 0], [Math.cos(b), Math.sin(b), 0], 0.039, '#fff6bc', 6, 4)
  }
  const mesh = piece('Markierung', l, light).mesh
  mesh.castShadow = mesh.receiveShadow = false
  return mesh
}
