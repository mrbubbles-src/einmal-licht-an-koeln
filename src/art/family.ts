import { Group, Vector3 } from 'three'
import { piece, type Lighting } from './felt.ts'
import { clamp, Loom, mix, origin, smooth, tau, V, type Vec } from './loom.ts'

const peach = '#ffbe91'
const silk = '#ffe8bc'
const ink = '#361e30'
const caramel = '#a73f25'
const braid = '#813021'
const snow = '#ddd1d7'
const lilac = '#9b8fab'
const ochre = '#ffad31'
const sea = '#197e83'
const rose = '#a33861'

function daisy(l: Loom, x: number, y: number, z: number, petals: string, core: string, size: number) {
  l.at(
    [x, y, z],
    origin,
    () => {
      for (let n = 0; n < 6; n++) {
        const a = (n * tau) / 6
        l.ball([Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0], [0.44, 0.245, 0.18], petals, 8, 0, [0, 0, a])
      }
      l.ball([0, 0, 0.115], [0.37, 0.37, 0.277], core, 12)
    },
    [size, size, size]
  )
}

// A curl is a bundle of three strands wound around a padded core.
function coil(l: Loom, from: Vec, to: Vec, through: Vec, color: string, highlight: string, r: number) {
  const x = V(from),
    y = V(to),
    c = V(through)
  const strand = (twist: number): Vec[] =>
    Array.from({ length: 15 }, (_, k) => {
      const p = k / 14
      const core = x.clone().lerp(c, p).lerp(c.clone().lerp(y, p), p)
      if (twist < 0) return core.toArray()
      const tangent = c.clone().sub(x).lerp(y.clone().sub(c), p).normalize()
      const normal = new Vector3(0, 0, 1).cross(tangent).normalize()
      const cross = tangent.clone().cross(normal)
      const phase = p * 10 + twist
      return core
        .addScaledVector(normal, r * 0.79 * Math.cos(phase))
        .addScaledVector(cross, r * 0.79 * Math.sin(phase))
        .toArray()
    })
  l.cord(strand(-1), r, color, 17)
  for (let i = 0; i < 3; i++)
    l.cord(strand((i * tau) / 3), r * 0.37, i === 0 ? highlight : color, 19, false, 0, 5)
}

function redHair(l: Loom) {
  l.ball([0, 0.204, -0.226], [1.068, 0.996, 0.981], braid, 28)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const a = j * 0.177 + 0.03
      coil(
        l,
        [-0.108, 1.122 - 0.305 * a, 0.185 - 0.649 * a],
        [(1.004 - 0.211 * a) * s, 0.173, -a + 0.257],
        [1.012 * s, 1.157 - 0.159 * a, 0.086 - 0.762 * a],
        j % 2 ? braid : '#9e3923',
        '#ba4b26',
        0.119
      )
    }
    for (let i = 0; i < 6; i++) {
      const t = i / 5,
        start: Vec = [-0.135, 0.997 - t * 0.22, 0.536 + t * 0.151]
      const end: Vec = [s * (1.015 - 0.3 * t), 0.04 + t * 0.39, 0.18 + 0.53 * t]
      coil(
        l,
        start,
        end,
        [s * (0.899 - 0.728 * t), 1.21 - 0.935 * t, 0.74 + 0.313 * t],
        i % 2 ? caramel : '#9a3821',
        '#d3622c',
        0.149 - 0.02 * t
      )
    }
    l.ball([s * 0.948, 0.174, 0.02], [0.181, 0.445, 0.443], braid, 16)
    coil(
      l,
      [s * 0.889, 0.425, 0.423],
      [s * 0.852, -0.124, 0.408],
      [s * 1.012, 0.03, 0.472],
      caramel,
      '#d3602f',
      0.088
    )
  }
  // Wisps on the parting, then a little hand-sewn flower slide.
  coil(l, [-0.11, 0.75, 0.66], [0.12, 0.28, 0.86], [-0.08, 0.396, 1.063], caramel, '#cb5028', 0.119)
  coil(l, [-0.05, 1.06, 0.144], [0.112, 1.27, 0.14], [-0.288, 1.442, 0.163], braid, '#c95325', 0.049)
  daisy(l, -0.704, 0.652, 0.887, ochre, '#d65425', 0.209)
  daisy(l, -0.892, 0.422, 0.729, silk, ochre, 0.122)
}

function plait(side: number) {
  const l = new Loom()
  for (let i = 0; i < 6; i++) {
    const a = side * (i % 2 === 0 ? 1 : -1)
    l.ball(
      [a * 0.062, -0.142 * i, 0],
      [0.185 - i * 0.01, 0.225 - i * 0.012, 0.155 - i * 0.008],
      i % 2 ? caramel : braid,
      14,
      0,
      [0, 0, a * 0.735]
    )
    l.cord(
      [
        [-a * 0.025, 0.129 - 0.142 * i, 0.091],
        [a * 0.063, 0.038 - 0.142 * i, 0.135 - i * 0.011],
        [a * 0.16, -0.062 - 0.142 * i, 0.08 - i * 0.006],
      ],
      0.021,
      '#cf5e2a',
      7
    )
  }
  l.ball([0, -0.974, 0], [0.148, 0.201, 0.16], caramel, 10)
  l.ball([0, -0.845, 0.024], [0.162, 0.097, 0.159], ochre, 12)
  for (const s of [-1, 1])
    l.hoop([s * 0.14, -0.85, 0.109], 0.105, 0.039, ochre, [0.165, 0, s * 0.419], 14, 0, [1.34, 0.69, 1])
  l.ball([0, -0.874, 0.156], 0.072, '#ffe787')
  return l
}

function silverHair(l: Loom) {
  l.ball([0, 0.272, -0.226], [1.113, 1.069, 1.046], lilac, 30)
  l.ball([0.073, 1.139, -0.381], [0.66, 0.563, 0.588], snow, 24)
  for (let i = 0; i < 7; i++) {
    const a = i / 6
    l.hoop(
      [0.07, 1.135, -0.38],
      0.555,
      0.041,
      i % 2 ? snow : '#c4b8cc',
      [0, (a - 0.5) * 2.7, 0.09],
      34,
      0,
      [1.09, 0.994, 1]
    )
  }
  l.hoop([0.06, 1.06, -0.32], 0.616, 0.076, rose, [Math.PI / 2 + 0.24, 0, 0.12])
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const n = i / 4
      coil(
        l,
        [-0.05, 0.79 + 0.334 * n, 0.547 - 0.504 * n],
        [s * 1.013, -0.009 + 0.35 * n, 0.155 - 0.38 * n],
        [s * (1.02 + 0.1 * n), 0.664 + 0.803 * n, 0.897 - 0.484 * n],
        i % 2 ? snow : '#c5bfd1',
        '#fff1e0',
        0.203
      )
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (0.947 + 0.082 * Math.cos(i * 2)),
        y = 0.465 - 0.249 * i
      l.ball([x, y, 0.263], [0.193, 0.239, 0.207], snow, 14)
      l.hoop([x, y, 0.44], 0.076, 0.032, '#c5b9c9', [0, s * 0.21, 0], 16)
      l.ball([x, y, 0.444], 0.062, silk)
    }
    coil(
      l,
      [-0.078, 0.823, 0.563],
      [s * 0.838, 0.288, 0.457],
      [s * 0.285, 0.401, 1.1],
      '#f4e3d7',
      snow,
      0.119
    )
  }
  daisy(l, 0.713, 0.865, 0.476, rose, ochre, 0.18)
}

function face(oma: boolean) {
  const l = new Loom()
  l.ball([0, 0, 0], [1, 0.948, 0.886], peach, 36)
  for (const s of [-1, 1]) {
    l.ball([s * 0.986, -0.165, 0.052], [0.165, 0.198, 0.155], peach, 16)
    l.ball([s * 1.025, -0.161, 0.171], [0.066, 0.099, 0.042], '#f18270', 12)
    if (oma) l.ball([s * 1.006, -0.342, 0.131], 0.08, ochre, 12)
    const rot: Vec = [0.354, s * 0.565, 0]
    l.at([s * 0.512, -0.324, 0.697], rot, () => {
      l.ball(origin, [0.19, 0.111, 0.032], oma ? '#f2897e' : '#ff7970', 17)
      if (!oma)
        for (const [x, y] of [
          [-0.116, 0.1],
          [-0.027, 0.149],
          [0.06, 0.093],
        ])
          l.ball([s * x, y, 0.029], 0.022, '#b65543', 8)
      if (oma) {
        for (const y of [0.129, 0.196])
          l.cord(
            [
              [0.025 * s, y, 0.018],
              [0.123 * s, y + 0.011, 0.019],
              [0.192 * s, y + 0.055, -0.01],
            ],
            0.0125,
            '#c0715f',
            6
          )
      }
    })
  }
  l.ball([0, -0.183, 0.875], oma ? [0.123, 0.103, 0.119] : [0.089, 0.072, 0.089], '#f89471', 16)
  if (oma) {
    silverHair(l)
    for (const s of [-1, 1]) {
      const r: Vec = [0.04, s * 0.238, 0]
      l.hoop([s * 0.363, -0.081, 0.932], 0.288, 0.037, '#653346', r, 44)
      l.hoop([s * 0.363, -0.081, 0.949], 0.287, 0.025, '#ffb34e', r, 44)
      l.cord(
        [
          [s * 0.64, -0.018, 0.859],
          [s * 0.843, 0.065, 0.654],
          [s * 1.021, -0.012, 0.173],
        ],
        0.031,
        '#874143',
        13
      )
      l.ball([s * 0.641, -0.02, 0.872], 0.056, '#ffc251')
      l.at([s * 0.363, -0.081, 0.961], r, () => {
        l.cord(
          [
            [-0.235, 0.143, 0.005],
            [-0.182, 0.223, 0.006],
            [-0.099, 0.267, 0.004],
          ],
          0.019,
          '#fff5b9',
          9,
          false,
          4
        )
      })
    }
    l.cord(
      [
        [-0.082, -0.071, 1.001],
        [0, -0.02, 1.04],
        [0.082, -0.071, 1.001],
      ],
      0.025,
      '#d4782d',
      9
    )
  } else redHair(l)
  return l
}

function body(oma: boolean) {
  const l = new Loom()
  const color = oma ? rose : sea
  l.ball([0, 0.331, -0.12], [0.878, 1.012, 0.634], color, 23)
  l.spool([0, 1.193, -0.065], 0.327, 0.369, 0.456, peach, 16)
  for (const s of [-1, 1]) {
    l.ball([s * 0.259, 1.055, 0.297], [0.34, 0.156, 0.168], silk, 16, 0, [0, -s * 0.2, s * 0.32])
    if (oma) {
      l.cord(
        [
          [s * 0.597, 0.916, 0.279],
          [s * 0.424, 0.711, 0.458],
          [s * 0.12, 0.391, 0.531],
          [s * 0.04, -0.323, 0.442],
        ],
        0.035,
        '#db6382'
      )
    } else {
      l.cord(
        [
          [s * 0.425, 1.014, 0.263],
          [s * 0.489, 0.723, 0.39],
          [s * 0.428, 0.511, 0.458],
        ],
        0.076,
        ochre
      )
      l.ball([s * 0.426, 0.526, 0.521], 0.077, '#e17432', 13)
      l.ball([s * 0.43, 0.544, 0.582], 0.028, silk)
    }
  }
  if (oma) {
    for (let i = 0; i < 3; i++) {
      l.ball([0, 0.654 - i * 0.325, 0.495], [0.094, 0.088, 0.054], ochre, 14)
      l.ball([0, 0.654 - i * 0.325, 0.546], 0.021, '#763a4a', 8)
    }
    daisy(l, 0.5, 0.75, 0.435, '#ffaea1', ochre, 0.167)
  } else {
    l.box([0, 0.12, 0.445], [0.975, 0.768, 0.136], ochre, 0.065)
    daisy(l, 0, 0.299, 0.539, silk, '#ec6739', 0.151)
    l.stitches([-0.42, 0.448, 0.522], [0.42, 0.448, 0.522], 11, '#aa4e36')
  }
  return l
}

function arm(light: Lighting, oma: boolean, side: number) {
  const sleeve = new Loom(),
    mitten = new Loom(),
    sweater = oma ? rose : sea
  sleeve.spool([0, 0.51, 0], 0.185, 0.225, 1.02, sweater, 16)
  sleeve.ball(origin, 0.225, sweater, 16)
  sleeve.ball([0, 1, 0], 0.183, sweater, 14)
  mitten.spool([0, 0.421, 0], 0.159, 0.194, 0.86, sweater, 16)
  for (let j = 0; j < 4; j++)
    mitten.spool(
      [0, 0.675 + j * 0.068, 0],
      0.187,
      0.185,
      0.074,
      j % 2 ? silk : oma ? '#ca5784' : '#48bab1',
      16
    )
  const palm = new Loom()
  palm.ball(origin, [0.194, 0.207, 0.158], peach, 18)
  palm.ball([side * 0.145, 0.047, 0.046], [0.098, 0.124, 0.088], peach, 13)
  const upper = piece('Oberarm', sleeve, light).mesh
  const fore = piece('Ärmel', mitten, light).mesh
  const hand = piece('Hand', palm, light).mesh
  const joint = V([side * 0.576, 0.782, -0.036])
  const up = V([0, 1, 0])
  const align = (part: typeof upper, from: Vector3, to: Vector3) => {
    const axis = to.clone().sub(from)
    part.position.copy(from)
    part.scale.y = axis.length()
    part.quaternion.setFromUnitVectors(up, axis.normalize())
  }
  return {
    upper,
    fore,
    hand,
    pose(to: Vec) {
      // Bend below and just outside the shoulder. Keep both cuffs at the wrist.
      const tip = V(to),
        axis = tip.clone().sub(joint)
      const pole = V([0.48 * side, -1, -0.078])
      const length = axis.length()
      axis.normalize()
      pole.addScaledVector(axis, -pole.dot(axis)).normalize()
      const elbow = joint
        .clone()
        .lerp(tip, 0.5)
        .addScaledVector(pole, Math.sqrt(Math.max(0.005, 0.68 ** 2 - (length / 2) ** 2)))
      align(upper, joint, elbow)
      align(fore, elbow, tip)
      hand.position.copy(tip)
      hand.rotation.z = side * -0.36
    },
  }
}

export interface Acting {
  seconds: number
  look: number
  nod: number
  tilt: number
  talking: number
  surprise: number
  grin: number
  wish: number
  swing: number
  reach: Vec
  rest: Vec
}

export class FamilyMember {
  readonly root = new Group()
  readonly head = new Group()
  private readonly oma: boolean
  private readonly eyes: Group[] = []
  private readonly brows: Group[] = []
  private readonly braids: Group[] = []
  private readonly lip: Group
  private readonly smile: Group
  private readonly arms: ReturnType<typeof arm>[] = []
  constructor(light: Lighting, oma: boolean) {
    this.oma = oma
    this.root.name = oma ? 'Oma' : 'Mia'
    this.root.add(piece('Strickjacke', body(oma), light).mesh, this.head)
    this.head.add(piece('Kopf', face(oma), light).mesh)
    for (const s of [-1, 1]) {
      if (!oma) {
        const tail = new Group()
        tail.position.set(s * 0.993, -0.116, 0.007)
        tail.add(piece('Zopf', plait(s), light).mesh)
        this.head.add(tail)
        this.braids.push(tail)
      }
      const pupil = new Loom()
      pupil.ball(origin, [0.082, 0.112, 0.059], ink, 18)
      pupil.ball([-0.018, 0.04, 0.055], 0.026, '#fffbe6', 9, 4)
      pupil.ball([0.024, -0.042, 0.05], 0.012, '#faac81', 7, 4)
      const eye = new Group()
      eye.rotation.y = 0.298 * s
      eye.add(piece('Knopfauge', pupil, light).mesh)
      const line = new Loom()
      line.cord(
        [
          [-0.106, -0.009, 0],
          [0, 0.033, 0.011],
          [0.105, -0.009, 0],
        ],
        oma ? 0.027 : 0.025,
        oma ? '#916d72' : braid,
        9
      )
      const brow = new Group()
      brow.add(piece('Braue', line, light).mesh)
      this.head.add(eye, brow)
      this.eyes.push(eye)
      this.brows.push(brow)
      const sleeve = arm(light, oma, s)
      this.arms.push(sleeve)
      this.root.add(sleeve.upper, sleeve.fore, sleeve.hand)
    }
    const lips = new Loom(),
      open = new Loom()
    lips.cord(
      [
        [-0.135, 0.069, -0.009],
        [-0.077, 0.018, 0.002],
        [0, 0.003, 0.018],
        [0.079, 0.018, 0.002],
        [0.135, 0.069, -0.009],
      ],
      0.021,
      '#7c3337',
      13
    )
    open.ball(origin, [0.126, 0.115, 0.033], '#642337', 14)
    open.ball([0, -0.057, 0.024], [0.077, 0.036, 0.017], '#f66b67', 12)
    this.smile = new Group()
    this.lip = new Group()
    this.smile.add(piece('Lächeln', lips, light).mesh)
    this.lip.add(piece('Mund', open, light).mesh)
    this.smile.position.set(0, -0.438, 0.812)
    this.lip.position.set(0, -0.39, 0.832)
    this.smile.rotation.x = this.lip.rotation.x = 0.417
    this.head.add(this.lip, this.smile)
  }
  act({ seconds, look, nod, tilt, talking, surprise, grin, wish, swing, reach, rest }: Acting) {
    const t = seconds + (this.oma ? 1.341 : 0)
    const breath = Math.sin(2.42 * t) * 0.012
    const direction = this.oma ? -1 : 1
    this.head.position.set(
      direction * 0.037,
      (this.oma ? 2.176 : 2.022) + breath + 0.026 * talking,
      0.021 + 0.068 * nod
    )
    this.head.rotation.set(
      nod + 0.018 * Math.sin(t * 1.263),
      direction * (look + 0.026 * Math.sin(1.11 * t)),
      tilt + 0.026 * Math.sin(1.516 * t),
      'YXZ'
    )
    const blink = (period: number, offset: number) => {
      const cycle = (t + offset) % period
      return smooth(Math.abs(cycle - 0.105) / 0.111)
    }
    const wide = clamp(surprise)
    const natural = Math.min(blink(4.884, 0.745), blink(7.285, 2.351))
    const lid = Math.max(0.083, Math.min(1 - wish, Math.max(natural, grin)))
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1
      this.eyes[i].position.set(s * 0.344 + direction * 0.026 * look, -0.082, 0.83)
      this.eyes[i].scale.y = lid * (1 + 0.18 * wide + 0.108 * grin)
      this.eyes[i].scale.x = 1 + 0.123 * wish + 0.062 * grin
      const dy =
        (this.oma ? 0.285 : 0.165) +
        0.058 * wide +
        0.014 * talking +
        (0.049 + s * 0.016) * grin -
        0.021 * wish
      this.brows[i].position.set(s * 0.359, dy, 0.835 - 0.47 * dy * dy)
      this.brows[i].rotation.set(-dy, s * 0.348, -s * (0.08 + 0.281 * wide))
      if (!this.oma)
        this.braids[i].rotation.set(
          -0.187 - 0.68 * nod,
          0.07,
          s * (0.259 + 0.078 * Math.sin(t * 2.15) + 0.184 * swing) - 0.39 * tilt
        )
      this.arms[i].pose(s === direction ? reach : rest)
    }
    const aperture = Math.max(wide * 0.473, talking)
    this.lip.visible = aperture > 0.127 + 0.096 * grin
    this.lip.scale.set(mix(1, 0.644, wide) + 0.265 * grin, 0.162 + aperture * (0.872 + 0.109 * grin), 1)
    this.smile.scale.set(1 + 0.357 * grin, 1 + 0.477 * grin, 1)
    this.smile.visible = !this.lip.visible
  }
}
