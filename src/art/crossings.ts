import { Loom, type Vec, tau, origin, star } from './loom.ts'
import { lamp } from './riverside.ts'

export const crossing: Vec = [2.16, 0.0, -0.035]
export const angle = 0.152
const iron = '#47827c',
  edge = '#96c6a2',
  dark = '#2a4852',
  honey = '#ffc065',
  red = '#dc4c45'
const spin: Vec = [Math.PI / 2, 0, 0]

export function bridge() {
  const l = new Loom()
  l.at(crossing, [0, angle, 0], () => {
    l.shade(0, 0, 4, 0.755, 0.314, 0.118)
    for (const x of [-2.964, -1.126, 1.126, 2.964]) {
      l.box([x, 0.312, 0], [0.294, 0.554, 0.863], '#906663', 0.043)
      l.box([x, 0.568, 0], [0.366, 0.155, 0.884], '#c79c83', 0.035)
      l.box([x, 0.11, 0], [0.381, 0.147, 0.905], '#745565', 0.027)
      for (let j = 0; j < 3; j++) l.box([x, 0.22 + j * 0.117, 0.432], [0.274, 0.025, 0.023], '#c89773')
    }
    l.box([0, 0.676, 0], [6.278, 0.147, 0.791], dark, 0.041)
    for (const s of [-1, 1]) {
      const z = s * 0.342
      l.bar([-3.12, 0.732, z], [3.12, 0.732, z], 0.05, edge, 8)
      for (const [x, w, h] of [
        [-2.045, 0.923, 0.724],
        [0, 1.124, 0.962],
        [2.045, 0.923, 0.724],
      ]) {
        const pos = (i: number, dy = 0): Vec => [
          x + w * (i * 2 - 1),
          0.769 + Math.sin(Math.PI * i) * h + dy,
          z,
        ]
        for (let i = 0; i < 10; i++) {
          const a = i / 10,
            b = (i + 1) / 10
          const p = pos(a)
          l.bar([p[0], 0.73, z], p, 0.027, iron)
          l.bar(pos(a), pos(b), 0.058, iron, 8)
          l.bar(pos(a, -0.148), pos(b, -0.148), 0.024, edge)
          l.bar(pos(a), pos(b, -0.148), 0.019, iron)
          if (s < 0 && i % 2 === 1) {
            const r = pos(a)
            l.bar(r, [r[0], r[1], -z], 0.024, iron)
          }
          if (s > 0) {
            l.ball([p[0], 0.751, z + 0.037], 0.029, honey, 6, 2)
            if (i % 2 === 0) l.glow([p[0], 0.761, z + 0.059], 0.48, '#ffb838', 0.63)
          }
        }
        l.cord(
          Array.from({ length: 11 }, (_, i) => pos(i / 10, 0.041)),
          0.029,
          edge,
          22
        )
      }
    }
    for (const x of [-3.02, 3.02])
      for (const s of [-1, 1]) {
        l.box([x, 0.493, s * 0.424], [0.134, 0.961, 0.162], '#935c4c', 0.026)
        lamp(l, x, s * 0.424, 1.129)
      }
  })
  return l
}

export function train() {
  const l = new Loom()
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.631
    l.box([x, 0.148, 0], [0.605, 0.244, 0.269], red, 0.052)
    l.box([x, 0.265, 0], [0.549, 0.051, 0.23], '#fff4d1', 0.018)
    l.box([x, 0.071, 0], [0.616, 0.03, 0.277], honey)
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++) {
        l.box([x + (j - 1.5) * 0.136, 0.174, side * 0.138], [0.096, 0.103, 0.015], '#fff4b6', 0, origin, 1)
      }
    for (const side of [-1, 1]) l.spool([x + side * 0.182, 0.044, 0], 0.053, 0.053, 0.29, dark, 8, spin)
  }
  l.ball([0.925, 0.138, 0.016], 0.053, '#fff5b2', 8, 2)
  l.glow([0.969, 0.139, 0.034], 0.647, '#ffcc7b', 0.634)
  return l
}

export function steamer() {
  const l = new Loom()
  l.shade(0, 0, 0.596, 0.602, 0.693, -0.002)
  // Bow, stern and bunting, in local space so the hull can rock on the river.
  for (let i = 0; i < 2; i++) {
    l.spool(
      [0, 0.075 + i * 0.126, 0],
      i ? 0.402 : 0.398,
      i ? 0.399 : 0.286,
      0.125,
      i ? '#f7d8a2' : '#bc3d45',
      20
    )
  }
  l.box([0, 0.319, 0], [0.51, 0.224, 0.492], '#fff1c7', 0.041)
  l.box([0, 0.453, 0], [0.59, 0.07, 0.521], red, 0.026)
  l.box([0.054, 0.54, 0], [0.282, 0.156, 0.286], '#fff2bb', 0.025)
  l.box([0.054, 0.635, 0], [0.32, 0.055, 0.32], dark, 0.023)
  for (const s of [-1, 1]) {
    l.spool([-0.138, 0.556, s * 0.134], 0.049, 0.057, 0.353, dark, 10)
    l.spool([-0.138, 0.654, s * 0.134], 0.057, 0.059, 0.067, red, 10)
    for (let i = -1; i <= 1; i++)
      l.box([i * 0.142, 0.347, s * 0.253], [0.079, 0.101, 0.017], honey, 0, origin, 1)
    l.box([s * 0.26, 0.334, 0], [0.015, 0.104, 0.315], honey, 0, origin, 1)
    l.ball([0, 0.209, s * 0.389], [0.15, 0.151, 0.044], dark, 12)
    l.hoop([0, 0.209, s * 0.423], 0.112, 0.022, red, origin, 16)
    l.ball([0, 0.209, s * 0.431], 0.042, honey, 6)
    l.glow([0, 0.34, s * 0.29], 0.753, '#ff9927', 0.48)
  }
  for (const sign of [-1, 1]) {
    const z = sign * 0.54
    l.cord(
      [
        [-0.386, -0.011, z],
        [-0.196, -0.009, z * 0.93],
        [0.076, -0.012, z * 0.911],
        [0.317, -0.013, z * 0.656],
      ],
      0.012,
      '#adcfd2',
      11
    )
    l.cord(
      [
        [-0.243, -0.017, z * 1.14],
        [-0.158, -0.017, z * 1.124],
        [-0.052, -0.015, z * 1.078],
      ],
      0.009,
      '#fff1c8',
      6
    )
  }
  l.bar([0.159, 0.641, 0], [0.159, 0.957, 0], 0.011, '#53364b')
  l.patch(
    [
      [0.158, 0.937],
      [-0.045, 0.89],
      [0.158, 0.817],
    ],
    0.018,
    red,
    0,
    0
  )
  return l
}
export function cotton() {
  const l = new Loom()
  l.ball(origin, 0.799, '#f4dcd1', 10)
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * tau
    l.ball([Math.cos(a) * 0.59, Math.sin(a) * 0.59, 0.23 * Math.sin(a * 2)], 0.453, '#fae1cf', 8)
  }
  return l
}

export const wheelCenter: Vec = [4.361, 1.417, -1.897]
export function fair() {
  const l = new Loom()
  l.at(wheelCenter, [0, -0.225, 0], () => {
    for (const z of [-0.238, 0.238]) {
      for (const x of [-0.708, 0.708]) {
        l.bar([x, -1.4, z], [0, 0, z], 0.055, '#b44b4f', 8)
        l.ball([x, -1.36, z], [0.132, 0.131, 0.137], honey, 8)
      }
      l.bar([-0.49, -0.926, z], [0.49, -0.926, z], 0.028, edge)
      l.ball([0, 0, z], 0.146, '#d94c3d', 12)
    }
    l.at([0, 0, 0.389], origin, () => l.patch(star(0.115), 0.044, honey, 0, 0.009, 2))
    l.glow([0, 0, 0.461], 1.22, '#ffab3a', 0.57)
  })
  return l
}
export function wheel() {
  const l = new Loom()
  for (const z of [-0.104, 0.104]) {
    l.hoop([0, 0, z], 1.145, 0.052, '#bd5953', origin, 60)
    l.hoop([0, 0, z], 0.953, 0.023, honey, origin, 60, 1)
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      x = Math.sin(a) * 1.13,
      y = Math.cos(a) * 1.13
    l.bar([0, 0, 0], [x, y, 0], 0.023, '#ffde98')
    l.bar([x, y, 0.143], [x, y, -0.143], 0.024, '#7f4656')
    l.ball([x, y, 0], [0.135, 0.145, 0.157], [red, '#589ca4', '#ffb03d', '#ad6192'][i % 4], 10)
    l.ball([x, y, 0.155], 0.064, '#ffde84', 8, 2)
    l.glow([x, y, 0.207], 0.557, '#ffb442', 0.68)
  }
  return l
}
export function tower() {
  const l = new Loom()
  l.at([-4.443, 0, -2.951], origin, () => {
    l.shade(0, 0, 0.54, 0.532, 0.66)
    l.spool([0, 1.672, 0], 0.096, 0.21, 3.344, '#dfafa3', 16)
    l.spool([0, 3.413, 0], 0.488, 0.177, 0.263, '#966674', 20)
    l.spool([0, 3.613, 0], 0.462, 0.491, 0.192, '#644666', 24)
    for (let i = 0; i < 3; i++)
      l.hoop(
        [0, 3.512 + 0.137 * i, 0],
        0.49 - i * 0.041,
        0.033,
        i === 1 ? honey : '#f2b887',
        spin,
        28,
        i === 1 ? 2 : 0
      )
    l.spool([0, 3.906, 0], 0.091, 0.336, 0.284, '#674667', 12)
    l.bar([0, 3.797, 0], [0, 4.846, 0], 0.053, '#ffc586', 8, 0, 0.42)
    for (let i = 0; i < 4; i++)
      l.spool([0, 4.096 + i * 0.202, 0], 0.061 - i * 0.008, 0.061 - i * 0.008, 0.09, red, 8)
    l.ball([0, 4.857, 0], 0.065, '#ff4e3b', 10, 2)
    l.glow([0, 4.881, 0], 0.644, '#ff4e38', 0.81)
  })
  return l
}

export function cablePoint(t: number): Vec {
  return [0.684 + t * 4.488, 3.03 - 0.58 * t - 0.409 * Math.sin(t * Math.PI), -3.321 + t * 3.94]
}
export function skyride() {
  const l = new Loom()
  for (const t of [0, 1]) {
    const [x, y, z] = cablePoint(t)
    for (const side of [-1, 1]) l.bar([x + side * 0.312, 0.02, z], [x, y, z], 0.058, '#e68056')
    l.bar([x - 0.25, y, z], [x + 0.25, y, z], 0.049, '#ffc262')
    l.ball([x, y + 0.088, z], 0.073, honey, 8, 1)
  }
  l.cord(
    Array.from({ length: 24 }, (_, j) => cablePoint(j / 23)),
    0.019,
    '#744351',
    48
  )
  return l
}
export function gondola() {
  const l = new Loom()
  l.bar([0, -0.235, 0], origin, 0.018, '#933245')
  l.box([0, -0.398, 0], [0.412, 0.327, 0.321], red, 0.077)
  l.box([0, -0.337, 0], [0.421, 0.122, 0.332], '#ffd47d', 0.02, origin, 1)
  l.box([0, -0.337, 0], [0.035, 0.13, 0.339], red)
  l.glow([0, -0.31, 0.172], 0.721, '#ff8b23', 0.47)
  return l
}
export function festoon() {
  const l = new Loom()
  const p = (a: number, s: number): Vec => [
    Math.sin(a) * 6.228,
    -0.206 - 0.493 * Math.abs(Math.sin(a * 6)),
    Math.cos(a) * 6.228 + s,
  ]
  l.cord(
    Array.from({ length: 193 }, (_, i) => p((i / 192) * tau, 0)),
    0.019,
    '#eb884b',
    360,
    true
  )
  for (let i = 0; i < 84; i++) {
    const a = (i * tau) / 84,
      pt = p(a, 0.017)
    l.ball(pt, 0.072, i % 2 ? honey : '#fff2a1', 8, 2)
    l.glow(pt, 0.917, '#ff9225', 0.821)
  }
  return l
}
