import { Loom, type Vec, type Tint, origin, tau, mix } from './loom.ts'

// Backstitched shop signs. Each digit is one position on a 3×3 stitch card.
const alphabet: Record<string, string[]> = {
  A: ['7139', '46'],
  B: ['713697', '46'],
  C: ['3179'],
  D: ['7126987'],
  E: ['3179', '45'],
  F: ['317', '45'],
  G: ['317965'],
  H: ['17', '39', '46'],
  I: ['13', '28', '79'],
  K: ['17', '349'],
  L: ['179'],
  M: ['17539'],
  N: ['7193'],
  O: ['13971'],
  P: ['71364'],
  R: ['71364', '59'],
  S: ['314697'],
  T: ['13', '28'],
  U: ['1793'],
  V: ['183'],
  Z: ['1379'],
}
export function sign(l: Loom, word: string, center: Vec, height: number, tint: Tint, vertical = false) {
  const size = height * 0.5
  for (let i = 0; i < word.length; i++) {
    const at = i - (word.length - 1) / 2
    const dot = (n: string): Vec => {
      const k = Number(n) - 1
      return [
        center[0] + size * (((k % 3) - 1) * 0.63 + (vertical ? 0 : at * 2.15)),
        center[1] + size * (1 - Math.floor(k / 3) - (vertical ? at * 2.91 : 0)),
        center[2],
      ]
    }
    for (const stroke of alphabet[word[i]]) {
      for (let j = 1; j < stroke.length; j++)
        l.bar(dot(stroke[j - 1]), dot(stroke[j]), height * 0.067, tint, 7, 2)
      for (const pin of new Set(stroke)) l.ball(dot(pin), height * 0.067, tint, 6, 2)
    }
  }
}

export const bright = ['#ffda67', '#eb5678', '#5dd6b0', '#ff9060', '#9ebcf9']
export const flat: Vec = [Math.PI / 2, 0, 0]
export const ink = '#49334c',
  linen = '#ffe2ad',
  pine = '#26686e',
  saffron = '#ffc05b'

export function garland(l: Loom, a: Vec, b: Vec, fall: number, count: number, pennants = false) {
  const at = (u: number): Vec => [
    mix(a[0], b[0], u),
    mix(a[1], b[1], u) - Math.sin(Math.PI * u) * fall,
    mix(a[2], b[2], u),
  ]
  l.cord(
    Array.from({ length: 13 }, (_, i) => at(i / 12)),
    0.012,
    ink,
    18
  )
  const angle = Math.atan2(a[2] - b[2], b[0] - a[0])
  for (let k = 0; k < count; k++) {
    const p = at((k + 0.5) / count)
    const color = bright[k % bright.length]
    if (pennants && k % 2) {
      l.at(p, [0, angle, 0.12 * Math.sin(k)], () =>
        l.patch(
          [
            [-0.089, 0],
            [0.089, 0],
            [0, -0.191],
          ],
          0.014,
          color,
          0,
          0.005,
          4
        )
      )
    } else {
      l.ball(p, [0.047, 0.063, 0.047], color, 8, 2)
      l.glow(p, 0.64, color, 0.73)
    }
  }
}
export function bunting(
  l: Loom,
  x: number,
  z: number,
  angle: number,
  span: number,
  high: number,
  count: number
) {
  l.at([x, 0, z], [0, angle, 0], () => {
    for (const s of [-1, 1]) {
      const side = (s * span) / 2
      l.spool([side, high / 2, 0], 0.021, 0.038, high, ink, 8)
      l.ball([side, high, 0], 0.053, saffron, 7, 2)
    }
    garland(l, [-span / 2, high, 0], [span / 2, high, 0], 0.252, count, true)
  })
}

export function umbrella(l: Loom, place: Vec, color: string) {
  l.at(place, origin, () => {
    l.bar([0, 0, 0], [0, 0.79, 0], 0.022, ink)
    l.spool([0, 0.239, 0], 0.182, 0.181, 0.044, linen, 12)
    l.spool([0, 0.027, 0], 0.087, 0.105, 0.05, ink, 8)
    l.shade(0, 0, 0.4, 0.4, 0.36)
    for (let i = 0; i < 10; i++)
      l.at(origin, [0, (i * tau) / 10, 0], () => {
        const dye = i % 2 ? color : '#fff4c4'
        l.at([0, 0.658, 0.171], [Math.PI * 0.648, 0, 0], () => {
          l.patch(
            [
              [-0.119, 0.2],
              [0.119, 0.2],
              [0, -0.192],
            ],
            0.024,
            dye,
            0,
            0.01
          )
        })
        l.ball([0, 0.56, 0.349], [0.117, 0.06, 0.044], dye, 7)
      })
    l.ball([0, 0.755, 0], 0.047, saffron, 7)
  })
}
export function balloon() {
  const l = new Loom()
  const outline = (u: number, k: number): Vec => {
    const v = Math.sin(u * Math.PI) ** 0.677 * (0.518 + 0.166 * u)
    return [v * Math.cos(k), u * 1.41 - 0.581, v * Math.sin(k)]
  }
  l.ball([0, 0.168, 0], [0.591, 0.654, 0.591], '#df4247', 20)
  l.spool([0, -0.365, 0], 0.473, 0.18, 0.424, '#de4045', 17)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    const tint = i % 2 ? '#ffe9ae' : '#fc6255'
    for (let j = 1; j <= 16; j++) {
      const low = 0.065 + ((j - 1) * 0.94) / 16,
        high = Math.min(1, low + 0.94 / 16)
      const r = Math.sin(low * Math.PI) ** 0.677 * 0.172
      l.bar(
        outline(low, a),
        outline(high, a),
        r,
        tint,
        8,
        0,
        (Math.sin(high * Math.PI) / Math.sin(low * Math.PI)) ** 0.677
      )
    }
    l.cord(
      Array.from({ length: 11 }, (_, n) => outline(n * 0.094 + 0.05, a + tau / 24)),
      0.015,
      '#ffb662',
      18
    )
    const p = outline(0.23, a)
    l.ball(p, 0.058, saffron, 8, 2)
    if (i % 2) l.glow(p, 0.331, '#ff882d', 0.413)
    if (i % 3 === 0)
      l.bar(outline(0.126, a), [0.131 * Math.cos(a), -0.916, 0.131 * Math.sin(a)], 0.011, ink)
  }
  l.hoop([0, -0.468, 0], 0.224, 0.035, '#ed8758', flat)
  l.ball([0, -0.481, 0], 0.105, '#ffb14d', 12, 2)
  l.glow([0, -0.48, 0], 1.61, '#ff9b32', 0.88)
  l.spool([0, -0.93, 0], 0.194, 0.164, 0.211, '#99533b', 12)
  for (let i = 0; i < 4; i++)
    l.hoop([0, -1.013 + i * 0.061, 0], 0.165 + 0.008 * i, 0.025, i % 2 ? '#ffba61' : '#c7753b', flat, 14)
  l.ball([0, 0.823, 0], 0.071, '#ffc252', 10)
  return l
}
