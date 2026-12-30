import { BufferGeometry, Float32BufferAttribute } from 'three'
import { Loom, type Vec, origin } from './loom.ts'
import { flat, ink, linen, pine, saffron, garland } from './ornaments.ts'

const vermilion = '#e55240',
  teal = '#36a89f',
  iron = '#2c5361'

// A convex, billowing sail sewn from two layers. The leech tapers to the head.
function canvas(l: Loom, side: number, red: boolean) {
  const at = (u: number, v: number): Vec => {
    const height = side < 0 ? 1.557 : 1.324
    return [
      side * (0.04 + v * (1 - u) * (side < 0 ? 0.683 : 0.513)),
      0.32 + u * height + 0.049 * v * (1 - u),
      0.025 + 0.17 * Math.sin(v * Math.PI) * (1 - u) + 0.073 * (1 - u),
    ]
  }
  for (let strip = 0; strip < 6; strip++) {
    const coords: number[] = [],
      indices: number[] = []
    for (let i = 0; i < 2; i++)
      for (let j = 0; j <= 8; j++) {
        coords.push(...at((strip + i) * 0.16662, j / 8))
        if (i === 1 && j > 0) {
          const a = j - 1
          indices.push(a, a + 1, a + 9, a + 1, a + 10, a + 9)
        }
      }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(coords, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const accent = red ? '#f1544b' : side < 0 ? '#ef5f4b' : '#f3a342'
    const tint = strip === 1 || strip === 5 || (red && strip === 3) ? accent : '#fff1c9'
    l.add(g, tint)
    g.setIndex(indices.reverse())
    g.computeVertexNormals()
    l.add(g, tint, [0, 0, -0.015])
  }
  l.cord(
    Array.from({ length: 10 }, (_, i) => at(0, i / 9)),
    0.024,
    saffron,
    17
  )
  l.bar(at(0, 1), at(0.999, 1), 0.012, linen)
}
function yacht(red: boolean) {
  const l = new Loom()
  l.patch(
    [
      [-0.801, 0.286],
      [-0.677, 0.026],
      [-0.478, -0.084],
      [0.454, -0.084],
      [0.842, 0.286],
    ],
    0.437,
    red ? vermilion : iron,
    0,
    0.044
  )
  l.box([0, 0.297, 0], [1.588, 0.078, 0.494], '#e49750', 0.033)
  l.bar([0, 0.252, 0], [0, 2.086, 0], 0.033, ink, 8)
  for (const s of [-1, 1]) {
    canvas(l, s, red)
    l.bar([0, 1.791, 0], [s * 0.771, 0.298, -0.139], 0.009, linen)
    l.stitches([-0.698, 0.231, s * 0.27], [0.708, 0.231, s * 0.27], 12, linen, 0.016)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.24
      l.hoop([x, 0.11, s * 0.273], 0.061, 0.012, linen, origin, 12)
      l.ball([x, 0.11, s * 0.273], [0.051, 0.051, 0.016], saffron, 8, 1)
    }
    l.glow([0, 0.117, s * 0.289], 0.953, '#ffb145', 0.49)
    for (let i = 0; i < 3; i++)
      l.cord(
        [
          [-0.953 - i * 0.148, 0.006, s * (0.314 + 0.118 * i)],
          [-0.522, 0.015, s * (0.39 + 0.036 * i)],
          [-0.16 + i * 0.092, 0.011, s * (0.316 + 0.053 * i)],
        ],
        0.016,
        '#a5e3de',
        11,
        false,
        3
      )
  }
  l.patch(
    [
      [-0.355, 1.993],
      [-0.011, 1.899],
      [-0.011, 2.096],
    ],
    0.02,
    vermilion,
    0,
    0.009
  )
  l.ball([0, 2.112, 0], 0.043, linen, 8, 2)
  l.glow([0, 2.143, 0], 0.725, '#fff78e', 0.771)
  return l
}
export const sail = () => yacht(false)
export const redSail = () => yacht(true)

export function swingBridge() {
  const l = new Loom()
  l.spool([0, 0.091, 0], 0.261, 0.336, 0.339, clay, 23)
  l.hoop([0, 0.202, 0], 0.286, 0.046, ink, flat)
  l.box([0, 0.323, 0], [2.217, 0.129, 0.484], iron, 0.047)
  for (let i = 0; i < 22; i++)
    l.box([(i - 10.5) * 0.098, 0.39, 0], [0.083, 0.062, 0.472], i % 2 ? '#dd9664' : '#e9ad83')
  for (const s of [-1, 1]) {
    const at = (i: number): Vec => [i * 0.247, 0.607 + 0.269 * (1 - Math.abs(i) / 4), s * 0.25]
    for (let i = -4; i <= 4; i++) {
      const p = at(i)
      l.bar([p[0], 0.347, p[2]], p, 0.027, teal)
      l.ball(p, 0.043, i % 2 ? saffron : linen, 7, 2)
      if (i < 4) {
        l.bar(p, at(i + 1), 0.034, pine)
        l.bar([p[0], 0.391, p[2]], at(i + 1), 0.016, iron)
        l.bar(p, [at(i + 1)[0], 0.39, p[2]], 0.012, pine)
      }
      if (i % 2 === 0) l.glow(p, 0.482, '#ffae46', 0.55)
    }
    l.hoop([0, 0.597, s * 0.29], 0.119, 0.043, vermilion, origin, 18)
  }
  return l
}

const clay = '#a54b47'
export const bridgeOrigin: Vec = [3.746, 0, 1.028]
export const bridgeAngle = -0.463
export function severin() {
  const l = new Loom()
  const mint = '#5cc5a8'
  l.at(bridgeOrigin, [0, bridgeAngle, 0], () => {
    for (const x of [-1.829, 0.269, 1.994]) {
      l.box([x, 0.285, 0], [0.24, 0.759, 0.771], iron, 0.053)
      l.box([x, 0.02, 0], [0.467, 0.188, 0.973], pine, 0.028)
    }
    l.box([0, 0.707, 0], [4.715, 0.196, 0.86], pine, 0.064)
    l.box([0, 0.815, 0], [4.699, 0.042, 0.82], '#8c6161', 0.014)
    for (const s of [-1, 1]) {
      const z = s * 0.443
      l.bar([-2.36, 0.813, z], [2.36, 0.813, z], 0.05, mint, 8)
      for (let j = 0; j < 28; j++) {
        const x = (j - 13.5) * 0.163
        l.bar([x, 0.815, z], [x, 0.987, z], 0.011, teal)
        if (j % 3 === 0) l.ball([x, 0.97, z], 0.029, saffron, 7, 2)
        if (j % 6 === 0) l.glow([x, 0.977, z], 0.412, '#ff953c', 0.548)
      }
      l.bar([-2.34, 0.979, z], [2.34, 0.979, z], 0.02, teal)
      l.bar([-2.333, 0.876, s * 0.119], [2.333, 0.876, s * 0.119], 0.027, ink)
      // A single, tapered A-pylon, with three stays per direction.
      const leg: Vec = [0.269, 0.465, s * 0.609],
        top: Vec = [0.269, 4.117, s * 0.029]
      l.bar(leg, top, 0.138, teal, 8, 0, 0.658)
      l.stitches(
        [leg[0] - 0.064, 0.612, leg[2] + s * 0.103],
        [top[0] - 0.034, top[1], top[2] + s * 0.082],
        27,
        '#c6ebc9',
        0.013
      )
      for (const d of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const initial: Vec = [0.269, 3.98 - i * 0.463, s * (0.061 + i * 0.074)]
          const end: Vec = [0.269 + d * ((d > 0 ? 1.887 : 2.353) - i * 0.407), 0.872, s * 0.49]
          l.bar(initial, end, 0.019, mint, 7)
          l.ball(end, 0.046, linen, 7, 1)
          if (i === 0) garland(l, initial, end, 0.061, 12)
        }
    }
    l.box([0.269, 1.376, 0], [0.173, 0.142, 1.023], teal, 0.027)
    l.spool([0.269, 4.128, 0], 0.09, 0.131, 0.171, mint)
    l.ball([0.269, 4.281, 0], 0.067, '#ff5543', 10, 2)
    l.glow([0.269, 4.294, 0], 0.913, '#ff5a37', 0.935)
  })
  return l
}

export function liftingCrane() {
  const l = new Loom()
  const base: Vec = [1.922, 0, 1.109],
    nose: Vec = [1.065, 2.478, 2.81]
  l.at(base, [0, -0.369, 0], () => {
    l.shade(0, 0, 0.773, 0.717, 0.772)
    for (const x of [-0.361, 0.361])
      for (const z of [-0.294, 0.294]) {
        l.bar([x, 0, z], [x * 0.349, 0.824, z * 0.477], 0.074, iron, 8)
        l.ball([x, 0.107, z], [0.112, 0.105, 0.055], ink, 10)
      }
    l.spool([0, 0.827, 0], 0.381, 0.334, 0.126, iron, 16)
    l.box([0, 1.201, -0.017], [0.513, 0.639, 0.707], '#da6740', 0.045)
    l.box([0, 1.528, -0.015], [0.626, 0.107, 0.812], ink, 0.031)
    l.box([0, 1.331, -0.017], [0.518, 0.214, 0.728], '#ffda67', 0.026, origin, 1)
    for (const x of [-0.202, 0, 0.202]) l.box([x, 1.314, 0.354], [0.039, 0.306, 0.032], iron)
    l.glow([0, 1.341, 0.42], 0.918, '#ffb147', 0.654)
    l.box([0, 1.349, -0.569], [0.59, 0.337, 0.372], iron, 0.041)
    for (const s of [-1, 1]) {
      l.bar([0.246 * s, 1.521, -0.395], [0.151 * s, 2.106, -0.284], 0.042, iron)
      l.bar([0.151 * s, 2.106, -0.284], [0.248 * s, 1.466, 0.252], 0.03, iron)
    }
  })
  const end = (u: number, s: number): Vec => [
    base[0] + (nose[0] - base[0]) * u + s * (0.156 - 0.112 * u),
    0.969 + (nose[1] - 0.969) * u,
    1.432 + (nose[2] - 1.432) * u,
  ]
  for (const s of [-1, 1]) {
    l.bar(end(0, s), end(1, s), 0.037, saffron)
    l.bar([1.969 + s * 0.143, 2.077, 0.833], end(1, s), 0.012, ink)
    for (let i = 0; i < 9; i++) l.bar(end(i / 9, s), end((i + 1) / 9, -s), 0.018, '#e8863a')
  }
  l.ball(nose, 0.092, vermilion, 9, 2)
  l.glow(nose, 0.756, '#ff8947', 0.691)
  return l
}
export function cargo() {
  const l = new Loom()
  l.box(origin, [0.364, 0.277, 0.358], '#df9241', 0.039)
  for (const s of [-1, 1]) {
    l.box([s * 0.11, 0, 0], [0.033, 0.303, 0.384], linen, 0.012)
    l.bar([0.138 * s, 0.135, 0], [0, 0.358, 0], 0.016, ink)
  }
  l.hoop([0, 0.351, 0], 0.062, 0.021, vermilion)
  return l
}
