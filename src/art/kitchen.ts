import { Group } from 'three'
import { piece, type Lighting } from './felt.ts'
import { Loom, seed, star, tau, type Vec } from './loom.ts'

const flat: Vec = [Math.PI / 2, 0, 0]
const cream = '#ffe5bc'
const rose = '#923657'
const copper = '#bf7040'

function cupboard() {
  const l = new Loom()
  l.box([0, -0.249, 13], [52, 0.476, 26.4], '#924036', 0.105)
  for (let i = 0; i < 27; i++) {
    const z = i * 0.99 + 0.31
    l.box([0, -0.078, z], [52, 0.144, 0.99], i % 2 ? '#b66b4c' : '#bd6f4a', 0.023)
    for (let j = 0; j < 4; j++) {
      const path: Vec[] = []
      for (let k = 0; k <= 24; k++)
        path.push([k * 1.25 - 15, -0.008, z - 0.38 + 0.246 * j + 0.067 * Math.sin(k * 1.68 + j + i * 0.44)])
      l.cord(path, 0.011, j % 2 ? '#c37851' : '#aa5c42', 30, false, 0, 4)
    }
  }
  // Gingham runner with a scalloped edge and a double row of embroidery.
  l.box([0, 0.005, 3.8], [36, 0.036, 7.36], rose, 0.017)
  for (let i = 0; i < 18; i++) {
    l.box([0, 0.026, 0.316 + i * 0.41], [36, 0.007, 0.19], '#bb5460')
  }
  for (let i = -34; i <= 34; i++) {
    const x = i * 0.41
    l.box([x, 0.032, 3.81], [0.205, 0.008, 7.335], '#ac445c')
    for (let j = 0; j < 18; j++) l.box([x, 0.037, 0.316 + j * 0.41], [0.205, 0.006, 0.19], '#d27069')
    l.ball([x, 0.026, 7.482], [0.215, 0.034, 0.18], cream, 8)
    l.ball([x, 0.061, 7.51], [0.048, 0.008, 0.052], rose, 7)
    l.at([x, 0.049, 7.09], flat, () => l.patch(star(0.107, 4, 0.472), 0.008, cream, 0, 0.002, 4))
  }
  for (const z of [0.181, 0.26, 6.83, 6.903, 7.304])
    l.stitches([-12, 0.044, z], [12, 0.044, z], 141, cream, 0.014)
  return l
}
function doily() {
  const l = new Loom()
  l.spool([0, 0, 0], 2.451, 2.425, 0.046, '#f3c28c', 84)
  for (const r of [2.35, 2.422, 2.506, 2.61]) l.hoop([0, 0.018, 0], r, 0.04, cream, flat, 96)
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * tau,
      x = Math.cos(a),
      z = Math.sin(a)
    l.hoop([x * 2.634, 0.027, z * 2.634], 0.148, 0.035, cream, flat, 14)
    l.ball([x * 2.417, 0.075, z * 2.417], [0.052, 0.038, 0.052], '#c76846', 7)
  }
  l.shade(0, 0, 2.53, 2.53, 0.825, 0.055)
  return l
}
function mug(color: string, side: number) {
  const l = new Loom()
  l.shade(0, 0, 0.86, 0.64, 0.59)
  l.spool([0, 0.052, 0], 0.643, 0.528, 0.084, cream, 36)
  l.hoop([0, 0.099, 0], 0.587, 0.019, color, flat, 36)
  l.hoop([side * 0.435, 0.424, -0.032], 0.237, 0.078, color, [0, -0.212 * side, 0], 26)
  l.spool([0, 0.472, 0], 0.431, 0.369, 0.693, color, 36)
  l.ball([0, 0.208, 0], [0.386, 0.145, 0.382], color, 25)
  l.hoop([0, 0.821, 0], 0.412, 0.041, cream, flat)
  l.spool([0, 0.83, 0], 0.382, 0.366, 0.022, '#632d24', 30)
  l.hoop([0, 0.835, 0], 0.34, 0.014, '#ae6a46', flat, 26)
  const pieces = [
    [0.06, 0.131, 0.346],
    [-0.129, 0.013, -0.407],
    [0.104, -0.131, -0.11],
  ]
  for (const [x, z, r] of pieces)
    l.box([x, 0.876, z], [0.191, 0.12, 0.171], '#fff4d8', 0.04, [0.11, r, 0.099])
  l.at([0, 0.469, 0.404], [-0.09, 0, 0], () => {
    const p: [number, number][] = []
    for (let i = 0; i < 32; i++) {
      const a = (i * tau) / 32
      p.push([
        0.181 * Math.sin(a) ** 3,
        0.012 * (12 * Math.cos(a) - 5 * Math.cos(a * 2) - 2 * Math.cos(a * 3) - Math.cos(a * 4)),
      ])
    }
    l.patch(p, 0.042, cream, 0.004, 0.008)
  })
  for (const y of [0.256, 0.695]) {
    const r = 0.378 + (y - 0.2) * 0.084
    for (let i = 0; i < 26; i++) {
      const at = (a: number): Vec => [r * Math.cos(a), y, r * Math.sin(a)]
      l.bar(at((i * tau) / 26), at(((i + 0.561) * tau) / 26), 0.009, cream, 5)
    }
  }
  return l
}
function woolBall() {
  const l = new Loom()
  l.shade(0, 0, 0.72, 0.56, 0.58)
  l.ball([0, 0.378, 0], 0.425, '#ad1833', 22)
  for (let i = 0; i < 22; i++) {
    const a = i * 0.532
    l.hoop(
      [0, 0.38, 0],
      0.412 + 0.012 * Math.sin(2 * a),
      0.031,
      ['#e8303e', '#bb1f30', '#fd5544'][i % 3],
      [a % 1.3, a * 0.76, a * 0.33],
      30
    )
  }
  for (const s of [-1, 1]) {
    const tip: Vec = [-0.419 + s * 0.207, 1.28 + s * 0.09, -0.103]
    l.bar([0, 0.59, 0], tip, 0.027, '#e7aa65', 9)
    l.ball(tip, 0.067, cream)
  }
  l.cord(
    [
      [0.042, 0.18, 0.303],
      [0.284, 0.044, 0.431],
      [0.736, 0.039, 0.384],
      [1.21, 0.039, 0.173],
      [1.414, 0.039, 0.46],
      [1.149, 0.043, 0.481],
      [1.553, 0.058, 0.128],
      [2.144, 0.049, 0.52],
    ],
    0.026,
    '#e03238',
    38
  )
  return l
}

function curtain(side: number) {
  const l = new Loom()
  for (let i = 0; i < 12; i++) {
    const x = (i * 0.335 - 0.26) * side
    const color = ['#a53956', '#c24a52', '#9e3758', '#b03751'][i % 4]
    const z = i % 2 ? 0.13 : -0.11
    const cord: Vec[] = [
      [x - 0.763 * side, -2.16, z + 0.09],
      [x - 0.38 * side, 0.672, z],
      [x + 0.165 * side, 2.13, z - 0.13],
      [x - 0.258 * side, 3.87, z],
      [x - 1.144 * side, 5.984, z + 0.04],
      [x - 1.36 * side, 9.5, z],
    ]
    l.cord(cord, 0.354, color, 24, false, 0, 10)
    if (i === 0) {
      for (let j = 0; j < 2; j++)
        l.cord(
          cord.map(([a, b, c]) => [a - (0.276 - 0.075 * j) * side, b, c + 0.226 + 0.074 * j]),
          0.034,
          j ? '#ee973e' : cream,
          22
        )
    }
  }
  l.cord(
    [
      [-0.332 * side, 2.025, -0.03],
      [0, 1.862, 0.443],
      [0.876 * side, 1.751, 0.614],
      [2 * side, 2.185, 0.395],
    ],
    0.105,
    '#fcaf41'
  )
  l.cord(
    [
      [-0.33 * side, 2.025, -0.01],
      [-0.49 * side, 1.853, 0.179],
      [-0.446 * side, 1.425, 0.392],
    ],
    0.029,
    cream
  )
  l.ball([-0.446 * side, 1.406, 0.395], 0.123, '#ffb541')
  l.spool([-0.446 * side, 1.182, 0.392], 0.079, 0.176, 0.318, '#ef9534', 16)
  return l
}

function garland() {
  const l = new Loom()
  const rnd = seed(412)
  const point = (x: number): Vec => [x, 4.87 - 0.533 * Math.cos(x * 1.163), -2.79]
  const cord: Vec[] = []
  for (let i = 0; i <= 52; i++) cord.push(point((i - 26) * 0.384))
  l.cord(cord, 0.022, '#793138', 74)
  for (let i = -16; i <= 16; i++) {
    const [x, y, z] = point(i * 0.575)
    l.bar([x, y, z], [x, y - 0.154, z], 0.027, copper, 7)
    const pos: Vec = [x, y - 0.181, z]
    l.ball(pos, [0.075, 0.109, 0.075], rnd() > 0.64 ? '#ff8b47' : '#ffce5c', 12, 2)
    l.glow(pos, 1.18, '#ff8934', 0.72)
  }
  return l
}

// A little strip of the Rhine, still hanging from its final row of loops.
export function knitting(light: Lighting) {
  const l = new Loom()
  const wood = '#ffc05c',
    blue = '#237d9d'
  l.box([-0.317, -0.256, 0], [0.648, 0.482, 0.065], blue, 0.032)
  for (let row = 0; row < 5; row++) {
    const y = -0.07 - 0.091 * row
    for (let col = 0; col < 6; col++) {
      const x = -0.588 + 0.108 * col
      const color = row === 2 || (row === 3 && col % 4 === 0) ? '#9edfea' : row % 2 ? '#46b8cd' : '#408ec3'
      for (const side of [-1, 1]) {
        l.ball([x + side * 0.021, y, 0.045], [0.026, 0.061, 0.019], color, 7, 0, [0, 0, -side * 0.54])
      }
      if (!row) l.hoop([x, -0.03, 0], 0.051, 0.019, '#55b6da', [0, Math.PI / 2, 0], 10)
    }
  }
  l.bar([-0.794, 0.005, 0], [0.203, 0.005, 0], 0.026, wood, 9)
  l.ball([0.188, 0.005, 0], 0.059, '#ffb239', 12)
  l.bar([-0.794, 0.005, 0], [-0.918, 0.005, 0], 0.026, cream, 8, 0, 0.03)
  l.bar([0.089, -0.015, 0.043], [-0.771, 0.346, 0.042], 0.027, wood, 9)
  l.ball([-0.771, 0.346, 0.042], 0.061, '#ffb239', 12)
  l.bar([0.089, -0.015, 0.043], [0.202, -0.062, 0.043], 0.026, cream, 8, 0, 0.03)
  l.cord(
    [
      [-0.615, -0.455, 0],
      [-0.668, -0.586, 0.031],
      [-0.572, -0.629, 0.061],
      [-0.557, -0.566, 0.044],
      [-0.674, -0.576, 0],
      [-0.764, -0.684, 0.066],
    ],
    0.021,
    blue,
    23
  )
  return piece('Der erste Rhein', l, light).mesh
}

export class Kitchen {
  readonly stage = new Group()
  readonly cups = new Group()
  readonly cloth
  readonly wool
  readonly curtains
  readonly lights
  readonly runner
  private steam: Group[] = []
  constructor(light: Lighting) {
    this.stage.add(piece('Küchentisch', cupboard(), light).mesh)
    const pad = new Loom()
    pad.box([0, 0, 9.3], [6.702, 0.045, 18.6], '#286064', 0.02)
    for (const s of [-1, 1]) {
      for (const pos of [3.269, 3.21])
        pad.stitches([s * pos, 0.029, 0.081], [s * pos, 0.029, 18.37], 104, '#68aaa0', 0.016)
    }
    for (const z of [0.096, 0.182])
      pad.stitches([-3.214, 0.027, z], [3.214, 0.027, z], 39, '#9cc9aa', 0.017)
    this.runner = piece('Nähunterlage', pad, light).mesh
    this.stage.add(this.runner)
    this.cloth = piece('Häkeldeckchen', doily(), light).mesh
    this.wool = piece('Wollknäuel', woolBall(), light).mesh
    this.lights = piece('Lichterkette', garland(), {
      ...light,
      uDusk: { value: 1 },
      uLightRadius: { value: -1 },
    }).mesh
    this.curtains = [-1, 1].map((s) => piece('Vorhang', curtain(s), light).mesh)
    this.stage.add(this.cups, this.cloth, this.wool, this.lights, ...this.curtains)
    for (const s of [-1, 1]) {
      const group = new Group()
      group.add(piece('Kakao', mug(s < 0 ? '#229999' : '#bf374b', s), light).mesh)
      this.cups.add(group)
      for (let i = 0; i < 2; i++) {
        const l = new Loom()
        l.cord(
          [
            [-0.05, 0, 0],
            [0.053, 0.212, 0.02],
            [-0.025, 0.408, 0.029],
            [0.082, 0.625, 0],
          ],
          0.02,
          cream,
          17,
          false,
          4
        )
        const wisp = new Group()
        const m = piece('Dampf', l, light).mesh
        m.material.transparent = true
        m.material.depthWrite = false
        m.castShadow = false
        wisp.add(m)
        this.steam.push(wisp)
        group.add(wisp)
      }
    }
  }
  set(
    seconds: number,
    spacing: number,
    tall: number,
    edge: number,
    push: number,
    tableDepth: number,
    post: number,
    pan: number,
    t: number
  ) {
    this.cups.children.forEach((g, i) => {
      const s = i * 2 - 1
      g.position.set(s * (spacing + 0.249 + 0.266 * tall), 0.063, 1.425 + tall * 0.96)
      g.rotation.y = -s * 0.293
      g.scale.setScalar(1 - 0.128 * tall)
    })
    this.wool.position.set(-spacing - 0.65 + 0.73 * tall - 6.15 * tall * post, 0.076, 3.97 + 0.39 * tall)
    this.runner.visible = tall > 0.13 && post > 0
    this.runner.position.set(0, 0.067, 1.187 + (1 - post) * 19)
    this.runner.scale.x = (edge + 0.18) / 3.35

    this.cloth.position.set(0, 0.067, tableDepth)
    this.cloth.scale.set(
      (1 - 0.262 * tall) * (1 - 0.99 * post),
      1,
      (1.327 - 0.357 * tall) * (1 - 0.99 * post)
    )
    this.cloth.visible = post < 0.92
    this.curtains.forEach((m, i) => {
      const part = Math.max(0, 1 - seconds / 2.132) ** 2
      m.position.set(pan + (i * 2 - 1) * (edge - 0.48 + push * 5.96 - part * 1.561), 0, -2.16)
      m.rotation.z = 0.049 * Math.sin(t * 0.86 + i * 0.4) + 0.065 * Math.sin(t * 2.57) * smoothWind(seconds)
    })
    this.lights.position.y = 0.047 * Math.sin(t * 0.843) + push * 19
    this.lights.rotation.z = 0.011 * Math.sin(t * 1.4)
    this.steam.forEach((p, i) => {
      const k = (t * 0.46 + i * 0.514 + Math.floor(i / 2) * 0.18) % 1
      p.position.set(0.085 * Math.sin(1.9 * t + i) + 0.034 * i - 0.051, 0.898 + 0.421 * k, 0)
      p.rotation.y = 0.72 * Math.sin(1.581 * t + i)
      p.scale.y = 0.5 + k * 0.66
      const m = p.children[0] as ReturnType<typeof piece>['mesh']
      m.material.opacity = 0.412 * Math.sin(Math.PI * k)
    })
  }
}
function smoothWind(seconds: number) {
  return Math.exp(-(((seconds - 50) / 3) ** 2))
}
