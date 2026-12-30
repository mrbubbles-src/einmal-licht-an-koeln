import { BufferGeometry, Float32BufferAttribute } from 'three'
import { Loom, type Vec, type Tint, seed, tau, origin } from './loom.ts'

export const radius = 6.12
export const center = (z: number) => 1.56 - 0.48 * z + 0.25 * Math.sin(z * 0.96)
const breadth = (z: number) => 1.53 + Math.cos(z * 0.65) * 0.32
let rng = seed(387)
export function resetLandscape() {
  rng = seed(387)
}

const blue = ['#3597af', '#287f9e', '#48abc0', '#266582', '#549eb5', '#3a869f']

function river(l: Loom) {
  // The cut of each bank follows the circular rim. Each row of yarn ends
  // on that rim rather than protruding beyond the edge of the cushion.
  const sample = (z: number, strand: number) => center(z) + breadth(z) * strand
  function strandPoint(t: number, f: number, height: number): Vec {
    const x = sample(t, f)
    const length = Math.hypot(x, t)
    const ratio = Math.min(1, radius / length)
    return [x * ratio, height, t * ratio]
  }
  function limit(side: number, f: number) {
    let a = 0,
      b = radius
    for (let i = 0; i < 16; i++) {
      const m = (a + b) / 2
      if (Math.hypot(sample(side * m, f), m) > radius) b = m
      else a = m
    }
    return a * side
  }
  const bank = (p: number, f: number, h: number): Vec => {
    const lo = limit(-1, f),
      hi = limit(1, f)
    return strandPoint(lo + (hi - lo) * p, f, h)
  }
  const positions: number[] = [],
    indices: number[] = []
  const n = 32
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      positions.push(...bank(i / n, (j * 2) / n - 1, 0.034))
      const q = i * (n + 1) + j
      if (i < n && j < n) indices.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2)
    }
  }
  const water = new BufferGeometry()
  water.setAttribute('position', new Float32BufferAttribute(positions, 3))
  water.setIndex(indices)
  water.computeVertexNormals()
  l.add(water, '#2e8fab', origin, origin, [1, 1, 1], 3)
  for (let j = 0; j <= 40; j++) {
    const f = j / 20 - 1
    const points = Array.from({ length: 25 }, (_, i) =>
      bank(i / 24, f, 0.03 + 0.009 * Math.sin(i + f * 10))
    )
    l.cord(points, 0.044, blue[j % blue.length], 56, false, 3, 5)
  }
  for (const s of [-1, 1]) {
    for (const [k, color] of ['#d6ae77', '#ffdb95', '#a58068'].entries()) {
      l.cord(
        Array.from({ length: 24 }, (_, i) => bank(i / 23, s * (1 + k * 0.065), 0.073)),
        0.075,
        color,
        72
      )
    }
    for (let i = 0; i < 48; i++) {
      l.bar(
        bank((i + 0.12) / 48, s * 1.04, 0.148),
        bank((i + 0.72) / 48, s * 1.04, 0.148),
        0.016,
        '#fff2bb'
      )
    }
  }
  for (let i = 0; i < 135; i++) {
    const [x, y, z] = bank(rng() * 0.95 + 0.025, rng() * 1.64 - 0.82, 0.089)
    const color = i % 6 === 0 ? '#ffe9a8' : i % 3 === 0 ? '#b7eef3' : '#78c9db'
    l.ball([x, y, z], [0.045 + rng() * 0.155, 0.012, 0.018 + rng() * 0.015], color, 6, i % 6 === 0 ? 1 : 0)
  }
}

export function cushion(l: Loom, turf: Tint = '#779e6c') {
  const horizontal: Vec = [Math.PI / 2, 0, 0]
  l.spool([0, -0.52, 0], 6.1, 5.86, 0.93, '#5d3c59', 120)
  l.hoop([0, -0.82, 0], 5.81, 0.23, '#472e4e', horizontal, 148)
  l.hoop([0, -0.64, 0], 5.99, 0.052, '#efaa70', horizontal, 148)
  l.hoop([0, -0.18, 0], 5.99, 0.205, '#749262', horizontal, 148)
  l.spool([0, -0.12, 0], radius, radius, 0.23, turf, 148)
  const rim = (a: number, h: number, r: number): Vec => [Math.sin(a) * r, h, Math.cos(a) * r]
  for (let strand = 0; strand < 3; strand++) {
    const points: Vec[] = []
    for (let j = 0; j < 800; j++) {
      const a = (j / 800) * tau,
        b = 110 * a + (strand * tau) / 3
      points.push(rim(a, -0.08 + 0.066 * Math.cos(b), 6.12 + 0.066 * Math.sin(b)))
    }
    l.cord(points, 0.059, ['#f9cd85', '#efa561', '#ffdf9a'][strand], 800, true, 0, 5)
  }
  for (let i = 0; i < 100; i++) {
    const a = (i / 100) * tau
    l.bar(rim(a - 0.012, -0.52, 6.065), rim(a + 0.012, -0.285, 6.125), 0.024, '#ffc386')
    l.bar(rim(a + 0.012, -0.52, 6.07), rim(a - 0.012, -0.285, 6.13), 0.022, '#f59679')
    l.bar(rim(a, -0.85, 6.04), rim(a + 0.035, -0.85, 6.04), 0.019, '#cf7794')
  }
}

const foliage = ['#4a937e', '#74ab71', '#38736d', '#44877c', '#95b766', '#4e997f', '#33837c', '#568d6e']
export function pompom(l: Loom, p: Vec, r: number, tint: Tint, rnd: () => number, stretch = 1) {
  l.at(
    p,
    origin,
    () => {
      l.ball(origin, [r * 0.98, r * 0.97, r * 0.98], tint, 12)
      for (let i = 0; i < 17; i++) {
        const a = i * 2.39996,
          b = ((i + 0.5) / 17) * 2 - 1,
          d = Math.sqrt(1 - b * b)
        const off = 0.695 * r,
          curl = 0.3 + rnd() * 0.113
        l.ball([Math.cos(a) * off * d, b * off, Math.sin(a) * off * d], curl * r, tint, 7)
      }
      for (let i = 0; i < 17; i++) {
        const a = i * 2.39996,
          b = ((i + 0.5) / 17) * 2 - 1,
          d = Math.sqrt(1 - b * b)
        const x = Math.cos(a) * d * r,
          z = Math.sin(a) * d * r
        l.bar(
          [x * 0.93, b * r * 0.93, z * 0.93],
          [x * 1.11 + 0.015, b * r * 1.11, z * 1.11],
          0.007,
          tint,
          3,
          0,
          0.2
        )
      }
    },
    [1, stretch, 1]
  )
}

export function tree(l: Loom, x: number, z: number, r: number, kind: number) {
  l.shade(x, z, r * 1.35, r * 1.26, 0.617)
  const h = r * (1.12 + rng() * 0.66)
  const tint = foliage[kind % foliage.length]
  l.spool([x, h * 0.5, z], 0.05, r * 0.22, h, '#805342', 8)
  l.bar([x, h * 0.5, z], [x + r * 0.48, h, z], 0.046, '#62403d')
  if (kind % 4 === 0) {
    for (let j = 0; j < 3; j++) {
      const y = h * 0.42 + r * (j * 0.62 + 0.65)
      l.spool([x, y, z], r * 0.12, r * (1.08 - j * 0.2), r * 1.45, tint, 10)
      l.hoop([x, y - r * 0.61, z], r * (0.94 - j * 0.18), 0.022, '#b1ce86', [Math.PI / 2, 0, 0], 14)
    }
  } else {
    const stretch = 1 + rng() * 0.46
    pompom(l, [x, h + 0.07, z], r, tint, rng, stretch)
    if (kind % 3 !== 2) {
      const cream = ['#8eb7a2', '#5bab88', '#afd28b', '#499a89'][kind % 4]
      for (let j = 0; j < 4; j++) {
        const a = j * 0.159
        l.hoop(
          [x + (j - 2) * 0.012, h + 0.067, z],
          r * (1.027 - 0.211 * a),
          0.012,
          cream,
          [a + 0.101, a * 0.76, kind % 2 ? -0.421 : 0.472],
          20,
          0,
          [0.98, stretch, 1]
        )
      }
    }
  }
}

export function lamp(l: Loom, x: number, z: number, height = 0.57) {
  l.shade(x, z, 0.185, 0.179, 0.53, 0.013)
  l.spool([x, height * 0.49, z], 0.025, 0.045, height, '#513a51', 7)
  l.spool([x, height, z], 0.09, 0.046, 0.09, '#b57b4f', 8)
  l.ball([x, height + 0.093, z], [0.089, 0.115, 0.089], '#ffce72', 8, 2)
  l.spool([x, height + 0.217, z], 0.013, 0.105, 0.094, '#543451', 8)
  l.glow([x, height + 0.092, z + 0.04], 1.28, '#ffb34e', 0.86)
  l.glow([x, 0.11, z], 1.05, '#ff9e38', 0.25)
}

export function landscape() {
  const l = new Loom()
  cushion(l)
  river(l)
  // Large patches of felt, trees and small cross-stitch flowers.
  const trees = [
    [-5.16, -1.7, 0.48],
    [-5.48, -0.64, 0.42],
    [-5.54, 0.18, 0.31],
    [-5.2, 1.05, 0.48],
    [-4.87, 2.24, 0.35],
    [-4.6, -2.62, 0.45],
    [-3.97, -3.48, 0.5],
    [-3.37, -4.12, 0.36],
    [-2.35, -4.86, 0.54],
    [-1.28, -4.94, 0.39],
    [-0.44, -5.27, 0.44],
    [0.44, -4.95, 0.36],
    [1.21, -4.66, 0.47],
    [1.91, -4.46, 0.33],
    [5.26, -1.27, 0.48],
    [5.49, 0.08, 0.42],
    [4.88, 0.8, 0.29],
    [5.19, 1.6, 0.38],
    [4.78, 2.48, 0.33],
    [3.99, 3.83, 0.38],
    [2.94, 4.27, 0.28],
    [2.62, 4.92, 0.37],
    [1.34, 5.36, 0.41],
    [0.57, 5.67, 0.24],
    [-3.8, 3.48, 0.45],
    [-4.32, 2.96, 0.28],
    [-2.98, 3.57, 0.25],
    [-3.12, 4.29, 0.37],
    [-0.65, 0.31, 0.32],
    [-2.72, -0.16, 0.33],
    [2.23, 2.75, 0.39],
    [4.15, -3.55, 0.25],
  ]
  trees.forEach(([x, z, r], i) => tree(l, x, z, r, i))
  for (let i = 0; i < 315; i++) {
    const a = rng() * tau,
      d = 5.9 * Math.sqrt(rng()),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d
    if (Math.abs(x - center(z)) < breadth(z) + 0.39) continue
    if (i % 4) {
      const color = i % 2 ? '#b3c97b' : '#64955d'
      l.bar([x - 0.05, 0.024, z - 0.04], [x + 0.05, 0.024, z + 0.04], 0.012, color, 4)
      l.bar([x + 0.05, 0.024, z - 0.04], [x - 0.05, 0.024, z + 0.04], 0.012, color, 4)
    } else {
      const color = ['#f8b23f', '#ff8675', '#fff5d5'][i % 3]
      l.ball([x, 0.05, z], 0.053, color, 6)
      l.ball([x + 0.078, 0.045, z + 0.035], 0.04, color, 6)
    }
  }
  for (const z of [-2.84, -1.85, 1.16, 2.35, 3.65, 4.58, 5.21]) {
    const x = center(z)
    for (const side of [-1, 1]) {
      const at = x + side * (breadth(z) + 0.28)
      if (Math.hypot(at, z) < 5.98) lamp(l, at, z, 0.39)
    }
  }
  return l
}
