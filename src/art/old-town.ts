import { Loom, type Tint, origin, tau, seed, star } from './loom.ts'
import { lamp } from './riverside.ts'

const dark = '#50384a',
  trim = '#ffe1ad',
  roof = '#8a3944'
const warm = ['#ffaf45', '#ffdb71', '#ff913e', '#ffd584']
let rnd = seed(7491)
export function resetWindowColours() {
  rnd = seed(7491)
}

export function casement(l: Loom, x: number, y: number, z: number, w: number, h: number, frame = dark) {
  l.box([x, y, z], [w + 0.042, h + 0.041, 0.038], frame)
  l.box([x, y, z + 0.023], [w, h, 0.023], warm[Math.floor(rnd() * 4)], 0, origin, 1)
  if (w > 0.107) l.box([x, y, z + 0.045], [0.017, h, 0.014], frame)
  if (h > 0.175) l.box([x, y + 0.018, z + 0.045], [w, 0.014, 0.014], frame)
  l.box([x, y - h * 0.5 - 0.026, z + 0.03], [w + 0.067, 0.038, 0.058], trim)
  l.glow([x, y, z + 0.09], w * 3.1, '#ff912a', 0.35)
}
export function gable(
  l: Loom,
  w: number,
  h: number,
  d: number,
  rise: number,
  wall: Tint,
  tiles: Tint,
  stepped = false
) {
  l.box([0, h * 0.5, 0], [w, h, d], wall, 0.036)
  l.patch(
    [
      [-w * 0.49, h - 0.031],
      [w * 0.49, h - 0.031],
      [0, h + rise],
    ],
    d - 0.023,
    wall,
    0,
    0.012
  )
  const angle = Math.atan2(rise, w * 0.5)
  const slant = Math.hypot(w * 0.5, rise) + 0.14
  for (const s of [-1, 1]) {
    l.at([s * w * 0.253, h + rise * 0.51, 0], [0, 0, -s * angle], () => {
      l.box(origin, [slant, 0.095, d + 0.126], tiles, 0.033)
      l.stitches(
        [-slant / 2, 0.044, d * 0.5 + 0.053],
        [slant / 2, 0.044, d * 0.5 + 0.053],
        7,
        '#ffc397',
        0.012
      )
      for (let j = 0; j < 5; j++) {
        const x = (j / 5 - 0.395) * slant
        l.bar([x, 0.049, -d * 0.49], [x, 0.049, d * 0.48], 0.012, roof, 5)
      }
    })
  }
  l.bar([0, h + rise + 0.047, -d * 0.555], [0, h + rise + 0.047, d * 0.555], 0.054, tiles)
  if (stepped) {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * w * 0.19,
        y = h + rise * (0.42 + 0.32 * (2 - Math.abs(i - 2)))
      l.box([x, (h + y) * 0.5, d * 0.5 + 0.05], [w * 0.199, y - h, 0.09], wall, 0.01)
      l.box([x, y, d * 0.5 + 0.06], [w * 0.218, 0.048, 0.118], trim)
    }
  }
}

export function home(
  l: Loom,
  x: number,
  z: number,
  angle: number,
  h: number,
  wall: Tint,
  tiles: Tint,
  style: number
) {
  l.at([x, 0.012, z], [0, angle, 0], () => {
    const w = 0.806,
      d = 0.86,
      rise = 0.55
    l.shade(0, 0, 0.842, 0.839, 0.74, 0.01)
    const stepped = style % 3 === 0,
      front = d * 0.5
    gable(l, w, h, d, rise, wall, tiles, stepped)
    l.box([-0.242, h + 0.39, -0.18], [0.143, 0.44, 0.17], wall, 0.016)
    l.box([-0.242, h + 0.604, -0.18], [0.188, 0.066, 0.208], tiles)
    l.box([0, 0.065, 0], [w + 0.032, 0.13, d + 0.035], '#9c6655', 0.022)
    const y = h - 0.205
    for (const side of [-1, 1]) {
      casement(l, side * 0.174, y, front, 0.131, 0.206)
      if (h > 1.3) casement(l, side * 0.174, y - 0.384, front, 0.131, 0.195)
      l.stitches(
        [side * 0.361, 0.14, front + 0.011],
        [side * 0.361, h - 0.02, front + 0.011],
        9,
        trim,
        0.01
      )
      if (h > 1.15)
        l.at([side * w * 0.5, y, 0], [0, (side * Math.PI) / 2, 0], () => {
          casement(l, 0, 0, 0, 0.163, 0.237)
        })
    }
    l.box([0, h + 0.016, front + 0.01], [w + 0.025, 0.05, 0.083], trim)
    casement(l, 0, h + 0.214, front + (stepped ? 0.1 : 0), 0.112, 0.151)
    l.box([0.174, 0.245, front + 0.02], [0.212, 0.49, 0.073], dark, 0.027)
    l.box([0.174, 0.26, front + 0.062], [0.155, 0.39, 0.029], style % 2 ? '#36757a' : '#ae4143', 0.013)
    l.ball([0.219, 0.24, front + 0.088], 0.022, '#fbd568', 6)
    casement(l, -0.148, 0.31, front, 0.213, 0.231)
    if (style % 2 === 0) {
      for (let j = 0; j < 7; j++) {
        const color = j % 2 === 1 ? '#fff5cf' : '#e45746'
        l.box([(j - 3) * 0.1, 0.548, front + 0.11], [0.1, 0.053, 0.273], color, 0, [0.28, 0, 0])
        l.ball([(j - 3) * 0.1, 0.499, front + 0.238], [0.053, 0.06, 0.02], color, 6)
      }
    } else {
      l.box([0, 0.514, front + 0.04], [w, 0.064, 0.11], trim)
      for (let j = 0; j < 7; j++)
        l.ball([-0.267 + 0.089 * j, y - 0.166, front + 0.087], 0.04, j % 2 ? '#bf484a' : '#77a060', 6)
    }
  })
}

export function fishMarket() {
  const l = new Loom()
  const colors = ['#ffae53', '#f27d67', '#a7d6c1', '#ffe19d', '#e37576', '#96bcd1']
  for (let i = 0; i < 6; i++) {
    const t = i - 2.5
    const x = -2.946 + t * 0.762,
      z = 1.271 + t * 0.365
    home(
      l,
      x,
      z,
      -0.418,
      [1.15, 1.56, 1.25, 1.64, 1.39, 1.04][i],
      colors[i],
      i % 3 === 1 ? '#63455f' : i % 2 ? '#b74b4d' : '#ac4e3e',
      i
    )
  }
  ;[
    [-4.55, 2],
    [-3.14, 2.38],
    [-2.06, 2.93],
  ].forEach(([x, z]) => lamp(l, x, z, 0.52))
  return l
}

export function village() {
  const l = new Loom()
  const homes: [number, number, number, number, string][] = [
    [-4.3, -1.69, 0.2, 0.91, '#ffc97a'],
    [-3.9, -2.61, 0.3, 1.27, '#eb9071'],
    [-3.08, -2.86, 0.26, 1, '#ffc593'],
    [-2.4, -3.47, 0, 1.1, '#ed8278'],
    [-1.42, -3.67, 0.1, 1.19, '#9cc9ae'],
    [-0.44, -3.76, -0.28, 1.36, '#ffbd6d'],
    [0.49, -3.62, -0.13, 1.2, '#ce807d'],
    [1.42, -3.32, -0.4, 1.17, '#ffe398'],
    [4.23, 1.06, 0.08, 1.08, '#ffc865'],
    [4.93, 0.77, -0.18, 0.79, '#ee908a'],
    [1.32, 4.43, -0.25, 0.78, '#f3876f'],
    [2.16, 4.32, 0.37, 0.9, '#ffce87'],
    [3.07, 3.8, 0.78, 0.74, '#9cceb6'],
  ]
  homes.forEach(([x, z, a, h, col], i) => {
    l.at(
      [x, 0, z],
      [0, a, 0],
      () => home(l, 0, 0, 0, h, col, i % 2 ? '#75415a' : '#ab5146', i),
      [0.86, 0.82, 0.86]
    )
  })
  return l
}

const cream = '#fcd7a2'
export function martin() {
  const l = new Loom()
  l.at([-3.848, 0, -0.725], [0, 0.3, 0], () => {
    l.shade(0, 0, 1.23, 1.69, 0.75)
    gable(l, 1.27, 1.29, 1.47, 0.72, cream, '#52657c')
    for (let j = -1; j < 2; j++) casement(l, j * 0.327, 0.904, 0.744, 0.171, 0.466)
    l.box([0, 2.046, -0.2], [1, 1.978, 1.09], '#f4c18c', 0.041)
    for (const y of [2.05, 2.36, 2.95]) l.box([0, y, -0.2], [1.08, 0.073, 1.137], '#ffe7b0', 0.017)
    for (let i = 0; i < 4; i++) {
      l.at([0, 0, -0.2], [0, (i * Math.PI) / 2, 0], () => {
        for (const x of [-0.23, 0, 0.23]) casement(l, x, 2.666, 0.553, 0.116, 0.274)
        const x = 0.461,
          z = 0.454
        l.spool([x, 2.472, z], 0.129, 0.134, 1.426, cream, 8)
        l.spool([x, 3.412, z], 0.015, 0.181, 0.613, '#59647e', 8)
        l.ball([x, 3.739, z], 0.038, '#ffce66', 7, 1)
      })
    }
    l.spool([0, 3.53, -0.2], 0.013, 0.765, 1.095, '#464565', 4, [0, Math.PI / 4, 0])
    l.bar([0, 3.93, -0.2], [0, 4.314, -0.2], 0.021, trim)
    l.bar([-0.108, 4.19, -0.2], [0.108, 4.19, -0.2], 0.015, trim)
    l.spool([0, 0.641, 0.655], 0.434, 0.475, 1.269, cream)
    l.spool([0, 1.44, 0.655], 0.016, 0.516, 0.422, '#605273')
    l.box([0, 0.29, 1.114], [0.225, 0.57, 0.047], dark, 0.02)
  })
  return l
}

const stone = '#887592',
  ivory = '#c2adc1',
  slate = '#3c385b',
  violet = '#574d76',
  gold = '#f5b560'
function lancet(l: Loom, x: number, y: number, z: number, w: number, h: number, col: Tint = '#ffc65b') {
  l.at([x, y, z], origin, () => {
    l.patch(
      [
        [-w * 0.58, 0],
        [w * 0.58, 0],
        [w * 0.58, h * 0.76],
        [0, h * 1.039],
        [-w * 0.58, h * 0.76],
      ],
      0.025,
      slate,
      0.012,
      0
    )
    l.patch(
      [
        [-w * 0.4, 0.043],
        [w * 0.4, 0.043],
        [w * 0.4, h * 0.722],
        [0, h * 0.942],
        [-w * 0.4, h * 0.722],
      ],
      0.018,
      col,
      0.035,
      0,
      1
    )
    l.bar([0, 0.01, 0.054], [0, h * 0.829, 0.054], w * 0.069, violet, 4)
    for (let i = 1; i <= 2; i++)
      l.bar([-w * 0.48, i * h * 0.3, 0.054], [w * 0.48, i * h * 0.3, 0.054], w * 0.057, violet, 4)
    l.glow([0, h * 0.439, 0.075], w * 3.8, '#ffac34', 0.425)
  })
}
function finial(l: Loom, x: number, y: number, z: number, h: number, r: number) {
  l.spool([x, y + h * 0.276, z], r * 0.7, r, h * 0.55, stone, 6)
  l.spool([x, y + h * 0.77, z], 0.004, r * 0.98, h * 0.53, slate, 6)
  l.ball([x, y + h * 1.04, z], r * 0.42, gold, 6, 1)
}
function spire(l: Loom, side: number) {
  l.at([side * 0.78, 0, 0.408], origin, () => {
    l.box([0, 2.867, 0], [0.789, 1.59, 0.841], stone, 0.035)
    for (const y of [2.29, 2.46, 3.51, 3.65]) {
      l.box([0, y, 0], [0.895, 0.075, 0.92], y === 3.65 ? ivory : violet, 0.018)
    }
    for (let i = 0; i < 4; i++) {
      l.at(origin, [0, (i * Math.PI) / 2, 0], () => {
        for (const x of [-0.159, 0.159]) lancet(l, x, 2.52, 0.434, 0.217, 0.821)
        l.bar([-0.38, 2.201, 0.412], [-0.38, 3.824, 0.412], 0.061, ivory)
        finial(l, -0.396, 3.49, 0.409, 0.813, 0.086)
        l.patch(
          [
            [-0.345, 3.56],
            [0.345, 3.56],
            [0, 4.11],
          ],
          0.057,
          stone,
          0.372,
          0.014
        )
        lancet(l, 0, 3.61, 0.419, 0.173, 0.392)
        l.stitches([-0.316, 3.6, 0.431], [0, 4.125, 0.431], 5, ivory, 0.015)
        l.stitches([0.316, 3.6, 0.431], [0, 4.125, 0.431], 5, ivory, 0.015)
      })
    }
    l.spool([0, 4.605, 0], 0.039, 0.516, 2.002, slate, 8, [0, Math.PI / 8, 0])
    for (let j = 0; j < 8; j++) {
      const a = ((j + 0.5) * tau) / 8,
        x = Math.sin(a),
        z = Math.cos(a)
      l.bar([x * 0.527, 3.639, z * 0.527], [x * 0.045, 5.63, z * 0.045], 0.038, ivory, 5, 0, 0.29)
      for (let i = 1; i < 7; i++) {
        const r = 0.552 - i * 0.069
        l.ball([x * r, 3.69 + i * 0.266, z * r], 0.038 - i * 0.002, gold, 5)
      }
    }
    for (let i = 0; i < 8; i++) {
      const r = 0.493 - i * 0.054
      l.hoop([0, 3.74 + i * 0.224, 0], r, 0.016, i % 2 ? stone : violet, [Math.PI / 2, 0, 0], 12)
    }
    l.bar([0, 5.46, 0], [0, 5.987, 0], 0.027, gold)
    l.bar([-0.106, 5.809, 0], [0.106, 5.809, 0], 0.021, gold)
    l.ball([0, 5.995, 0], 0.046, '#ffe494', 8, 2)
    l.glow([0, 5.995, 0], 0.648, '#ffb84c', 0.72)
  })
}

export function cathedral(upper: boolean) {
  const l = new Loom()
  l.at([-1.137, 0, -1.416], [0, -0.328, 0], () => {
    if (upper) {
      spire(l, -1)
      spire(l, 1)
      return
    }
    l.shade(0, -0.331, 2.24, 2.27, 0.825)
    l.box([0, 0.13, -0.454], [2.744, 0.266, 2.913], violet, 0.072)
    l.box([0, 1.06, -0.455], [2.068, 2.055, 2.609], stone, 0.062)
    gable(l, 1.396, 2.169, 1.79, 0.746, stone, slate)
    l.at([0, 1.741, 0.931], origin, () => {
      l.spool(origin, 0.433, 0.433, 0.081, slate, 32, [Math.PI / 2, 0, 0])
      l.hoop([0, 0, 0.073], 0.443, 0.044, ivory)
      l.hoop([0, 0, 0.072], 0.331, 0.019, gold)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * tau
        l.ball(
          [0.251 * Math.sin(a), 0.251 * Math.cos(a), 0.068],
          [0.059, 0.12, 0.02],
          i % 2 ? '#f69265' : '#ffd370',
          8,
          2,
          [0, 0, -a]
        )
      }
      l.ball([0, 0, 0.085], 0.121, '#ffc949', 10, 2)
      l.glow([0, 0, 0.152], 1.921, '#ffa843', 0.53)
    })
    for (const side of [-1, 1]) {
      l.box([side * 0.78, 1.224, 0.412], [0.859, 2.358, 0.917], stone, 0.024)
      for (const x of [side * 1.169, side * 0.415]) {
        l.spool([x, 1.23, 0.911], 0.067, 0.109, 2.43, ivory, 7)
        finial(l, x, 2.26, 0.911, 0.624, 0.086)
      }
      for (const y of [0.48, 1.17, 2.207]) l.box([side * 0.779, y, 0.434], [0.898, 0.085, 1.02], violet)
      for (const x of [side * 0.643, side * 0.91]) lancet(l, x, 1.259, 0.879, 0.222, 0.826)
      lancet(l, side * 0.775, 0.19, 0.903, 0.414, 0.861)
      l.at([side * 1.034, 0, -0.882], [0, (side * Math.PI) / 2, 0], () => {
        for (let i = -1; i <= 1; i++) {
          const x = i * 0.58
          lancet(l, x, 0.713, 0, 0.346, 1.163)
          l.bar([x - 0.25, 0.249, 0.257], [x - 0.25, 1.99, 0.065], 0.083, ivory)
          finial(l, x - 0.25, 1.902, 0.074, 0.686, 0.095)
        }
      })
      l.bar([side * 0.513, 2.187, 0.95], [0, 2.963, 0.95], 0.047, ivory)
    }
    l.patch(
      [
        [-0.36, 0.19],
        [0.36, 0.19],
        [0.36, 0.769],
        [0, 1.197],
        [-0.36, 0.769],
      ],
      0.113,
      violet,
      0.938,
      0.023
    )
    lancet(l, 0, 0.11, 1.01, 0.469, 0.91)
    l.at([0, 2.498, 0.996], origin, () => l.patch(star(0.115), 0.04, gold, 0, 0.006, 2))
    finial(l, 0, 2.878, 0, 0.79, 0.124)
  })
  return l
}
