import { Loom, type Vec, tau, origin, star } from './loom.ts'
import { casement } from './old-town.ts'
import { ink, linen, pine, flat, sign, saffron } from './ornaments.ts'
import { lamp } from './riverside.ts'

const copper = '#409491',
  tile = '#a65146',
  red = '#dc6550'

export function works() {
  const l = new Loom()
  l.at([-3.095, 0, -1.47], [0, 0.16, 0], () => {
    l.shade(0, 0, 1.88, 1.2, 0.76)
    l.box([0, 0.558, 0], [2.46, 1.12, 1.55], tile, 0.05)
    l.box([0, 0.09, 0], [2.51, 0.18, 1.59], '#804458', 0.021)
    for (const z of [-0.78, 0.78]) {
      l.at([0, 0, z], [0, z < 0 ? Math.PI : 0, 0], () => {
        for (let i = 0; i < 9; i++) {
          const x = (i - 4) * 0.26
          casement(l, x, 0.714, 0.008, 0.163, 0.402)
          if (i % 3 === 0) l.box([x - 0.132, 0.604, 0.042], [0.066, 1.07, 0.062], red, 0.009)
        }
        l.stitches([-1.19, 1.034, 0.046], [1.19, 1.034, 0.046], 22, '#f8ab73', 0.018)
      })
    }
    for (let i = 0; i < 3; i++) {
      l.at([0.815 * (i - 1), 1.115, 0], origin, () => {
        l.patch(
          [
            [-0.402, 0],
            [0.402, 0],
            [0.314, 0.522],
          ],
          1.54,
          '#bf5c4d',
          0,
          0.024
        )
        l.box([-0.05, 0.326, 0], [1, 0.093, 1.688], pine, 0.028, [0, 0, 0.574])
        l.box([0.395, 0.29, 0], [0.047, 0.475, 1.527], '#ffb969', 0.015, [0, 0, 0.152], 1)
        for (let k = 0; k < 6; k++)
          l.box([0.429, 0.29, (k - 2.5) * 0.24], [0.031, 0.528, 0.038], ink, 0, [0, 0, 0.152])
        l.stitches([-0.424, 0.08, 0.834], [0.32, 0.56, 0.834], 7, linen, 0.016)
        l.ball([0.05, 0.109, 0.802], 0.082, saffron, 8, 2)
      })
    }
    const a = 3.325
    l.spool([-0.79, a / 2, -0.26], 0.168, 0.255, a, '#9b4545', 20)
    for (let i = 0; i < 6; i++)
      l.spool(
        [-0.79, a - 0.058 - i * 0.294, -0.26],
        0.192 + i * 0.009,
        0.197 + i * 0.009,
        0.113,
        i % 2 ? linen : '#ca6252',
        20
      )
    l.hoop([-0.79, a, -0.26], 0.188, 0.044, ink, flat)
    l.ball([-0.79, a + 0.067, -0.26], 0.063, '#ff815a', 6, 2)
    l.glow([-0.79, a + 0.066, -0.26], 0.855, '#ff8451', 0.88)
    l.at([-1.242, 0, 0], [0, -Math.PI / 2, 0], () => {
      for (const x of [-0.41, 0, 0.41]) casement(l, x, 0.63, 0, 0.209, 0.469)
    })
  })
  return l
}

export const lantern: Vec = [-1.09, 4.538, -1.323]
export function lighthouse() {
  const l = new Loom()
  l.at([lantern[0], 0, lantern[2]], [0, 0.069, 0], () => {
    l.shade(0, 0, 1.25, 1.12, 0.87)
    l.box([0, 1.063, 0], [1.39, 2.127, 1.32], '#984147', 0.04)
    for (let i = 0; i < 4; i++)
      l.at(origin, [0, (i * Math.PI) / 2, 0], () => {
        const front = i % 2 ? 0.707 : 0.678
        for (const x of [-0.592, 0.592]) {
          l.box([x, 1.017, front], [0.134, 2.09, 0.088], red, 0.021)
          l.stitches([x, 0.07, front + 0.05], [x, 1.98, front + 0.05], 15, '#f09a6b')
        }
        for (const y of [0.498, 1.186, 1.81])
          for (const x of [-0.307, 0, 0.307]) casement(l, x, y, front, 0.176, 0.317)
      })
    for (let k = 0; k < 3; k++)
      l.box(
        [0, 2.04 + 0.093 * k, 0],
        [1.54 + 0.074 * k, 0.102, 1.51 + 0.074 * k],
        k === 1 ? linen : tile,
        0.038
      )
    l.spool([0, 3.126, 0], 0.46, 0.63, 1.869, '#bd5743', 36)
    for (let i = 0; i < 17; i++) {
      const radius = 0.633 - i * 0.0092
      l.hoop([0, 2.256 + i * 0.104, 0], radius, 0.012, i % 4 ? '#eb8060' : linen, flat, 36)
    }
    for (let j = 0; j < 4; j++)
      l.at(origin, [0, (j * tau) / 4, 0], () => {
        l.at([0, 3.118, 0.592], [0.09, 0, 0], () => {
          l.box(origin, [0.314, 1.52, 0.053], pine, 0.024)
          sign(l, 'HELIOS', [0, 0.006, 0.034], 0.152, '#ffedac', true)
        })
      })
    l.spool([0, 3.988, 0], 0.739, 0.481, 0.207, '#803743', 36)
    for (let i = 0; i < 16; i++)
      l.at(origin, [0, (i * tau) / 16, 0], () => {
        l.bar([0, 3.809, 0.455], [0, 4.117, 0.725], 0.046, tile)
        l.bar([0, 4.122, 0.748], [0, 4.409, 0.748], 0.016, ink)
        if (i % 2) l.ball([0, 4.126, 0.767], 0.039, saffron, 7, 2)
      })
    l.spool([0, 4.121, 0], 0.793, 0.77, 0.1, pine, 36)
    for (const y of [4.24, 4.412]) l.hoop([0, y, 0], 0.75, 0.018, ink, flat)
    l.spool([0, 4.5, 0], 0.478, 0.478, 0.717, '#ffe292', 32, origin, 2)
    for (let i = 0; i < 12; i++)
      l.at(origin, [0, (i * tau) / 12, 0], () => {
        l.bar([0, 4.112, 0.488], [0, 4.895, 0.488], 0.03, pine)
        if (i % 3 === 0) l.glow([0, 4.569, 0.56], 2.08, '#ffb437', 0.74)
      })
    for (const y of [4.211, 4.736, 4.835]) l.hoop([0, y, 0], 0.493, 0.03, ink, flat)
    l.spool([0, 4.859, 0], 0.544, 0.667, 0.125, pine, 32)
    l.ball([0, 4.876, 0], [0.565, 0.441, 0.565], copper, 24)
    for (let i = 0; i < 8; i++)
      l.at(origin, [0, (i * tau) / 8, 0], () => {
        l.cord(
          [
            [0, 4.93, 0.56],
            [0, 5.163, 0.437],
            [0, 5.306, 0.173],
            [0, 5.32, 0],
          ],
          0.02,
          pine,
          13
        )
      })
    l.spool([0, 5.392, 0], 0.027, 0.1, 0.326, saffron, 10)
    l.ball([0, 5.563, 0], 0.083, '#ffe091', 10, 2)
  })
  return l
}

export function beacon() {
  const l = new Loom()
  for (const s of [-1, 1]) {
    l.glow([s * 0.594, 0, 0], 2.816, '#ffd56a', 0.91)
    for (let i = 0; i < 11; i++) {
      const k = i / 11
      l.glow([s * (0.641 + 1.48 * k), 0, 0], 0.43 + k * 0.962, '#ffe296', 0.265 * (1 - k))
    }
  }
  l.ball(origin, 0.045, linen, 6, 2)
  return l
}

export function bath() {
  const l = new Loom()
  l.at([0.88, 0, 0.054], [0, -0.045, 0], () => {
    l.shade(0, 0, 1.557, 0.84, 0.83)
    l.box([0, 0.578, 0], [2.52, 1.16, 1.07], '#f6c484', 0.055)
    l.box([0, 1.182, 0], [2.65, 0.112, 1.207], '#8b4d50', 0.037)
    l.box([0, 1.349, 0], [2.453, 0.411, 1.129], pine, 0.189)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) casement(l, s * (0.587 + j * 0.234), 0.711, 0.549, 0.142, 0.394)
      for (const x of [0.44, 1.187]) l.box([s * x, 0.639, 0.598], [0.106, 1.141, 0.088], linen, 0.025)
      l.ball([s * 0.856, 1.526, 0], [0.372, 0.274, 0.427], copper, 16)
      l.spool([s * 0.856, 1.863, 0], 0.025, 0.08, 0.2, saffron, 10)
      l.at([1.267 * s, 0, 0], [0, (Math.PI * s) / 2, 0], () => {
        for (const x of [-0.274, 0, 0.274]) casement(l, x, 0.632, 0, 0.148, 0.312)
      })
      lamp(l, 1.26 * s, 0.686, 0.38)
    }
    l.patch(
      [
        [-0.47, 0],
        [0.47, 0],
        [0.47, 1.32],
        [0.27, 1.61],
        [0, 1.819],
        [-0.27, 1.61],
        [-0.47, 1.32],
      ],
      0.179,
      linen,
      0.57,
      0.031
    )
    l.cord(
      [
        [-0.51, 1.311, 0.687],
        [-0.37, 1.56, 0.687],
        [0, 1.841, 0.687],
        [0.37, 1.56, 0.687],
        [0.51, 1.311, 0.687],
      ],
      0.049,
      pine,
      18
    )
    l.hoop([0, 1.316, 0.681], 0.236, 0.047, copper)
    l.spool([0, 1.316, 0.682], 0.237, 0.237, 0.03, '#ffbe4c', 26, flat, 1)
    l.at([0, 1.316, 0.726], origin, () => l.patch(star(0.17, 8, 0.514), 0.022, linen))
    l.glow([0, 1.322, 0.78], 0.978, '#ffc347', 0.71)
    l.box([0, 0.5, 0.677], [0.584, 0.84, 0.071], pine, 0.033)
    l.box([0, 0.374, 0.733], [0.417, 0.557, 0.068], ink, 0.032)
    for (const s of [-1, 1]) casement(l, 0.099 * s, 0.461, 0.765, 0.092, 0.269)
    sign(l, 'BAD', [0, 0.79, 0.721], 0.129, linen)
    for (let i = 0; i < 3; i++)
      l.box(
        [0, 0.045 + i * 0.074, 0.861 - i * 0.081],
        [0.84 - 0.076 * i, 0.108, 0.364],
        i % 2 ? '#a16a55' : '#f3d09f',
        0.024
      )
  })
  return l
}

export function mosque() {
  const l = new Loom()
  l.at([3.44, 0, -0.951], [0, -0.364, 0], () => {
    l.shade(0, 0, 1.632, 1.591, 0.85)
    l.spool([0, 0.274, 0], 1.27, 1.26, 0.548, '#edc99c', 36)
    l.spool([0, 0.635, 0], 1.296, 1.258, 0.184, linen, 36)
    const center: Vec = [0, 0.67, 0]
    l.ball(center, [1.109, 1.653, 1.099], '#449199', 27)
    for (let i = 0; i < 28; i++)
      l.at(origin, [0, (i * tau) / 28, 0], () => {
        l.bar([0, 0.122, 1.212], [0, 0.489, 1.212], 0.099, pine, 8)
        l.box([0, 0.29, 1.268], [0.154, 0.329, 0.046], i % 3 ? '#ffc261' : '#ffe19f', 0.014, origin, 1)
        if (i % 3 === 0) l.glow([0, 0.306, 1.358], 0.682, '#f9a446', 0.617)
      })
    // Pale, leaf-like stone ribs sweep up around the blue glass.
    for (let i = 0; i < 22; i++) {
      const a = (i * tau) / 22
      const profile = (u: number): Vec => {
        const f = (u * Math.PI) / 2,
          radius = 1.132 * Math.cos(f)
        return [
          Math.sin(a + u * 0.36) * radius,
          0.684 + 1.662 * Math.sin(f),
          Math.cos(a + u * 0.36) * radius,
        ]
      }
      const rib = i % 11
      const points = Array.from({ length: 15 }, (_, j) => profile(j / 14))
      if (rib > 1 && rib < 9) {
        for (let j = 0; j < 14; j++) {
          const r = 0.177 * Math.cos(((j / 14) * Math.PI) / 2)
          l.bar(
            points[j],
            points[j + 1],
            r,
            '#fff0c9',
            9,
            0,
            Math.max(0.2, (Math.cos((((j + 1) / 14) * Math.PI) / 2) * 0.177) / r)
          )
        }
      } else {
        l.cord(points, 0.024, linen, 23)
        for (let k = 0; k < 7; k++) {
          const pt = profile(0.041 + k * 0.097)
          l.ball(pt, 0.031, '#ffdc76', 6, 1)
        }
      }
    }
    l.spool([0, 2.394, 0], 0.036, 0.163, 0.164, '#e6a558', 12)
    l.ball([0, 2.496, 0], 0.058, saffron, 10, 2)
    for (let i = 0; i < 4; i++)
      l.box([0, 0.064 + i * 0.113, 1.404 - i * 0.078], [1.004 - 0.076 * i, 0.126, 0.345], linen, 0.027)
    for (const s of [-1, 1]) {
      l.at([s * 1.299, 0, -0.369], origin, () => {
        l.spool([0, 1.737, 0], 0.093, 0.165, 3.474, '#f7dab1', 18)
        l.spool([0, 3.017, 0], 0.169, 0.108, 0.309, pine, 16)
        l.spool([0, 3.23, 0], 0.161, 0.164, 0.152, '#ffe792', 16, origin, 2)
        for (const y of [3.121, 3.33]) l.hoop([0, y, 0], 0.149, 0.035, linen, flat)
        l.spool([0, 3.613, 0], 0.018, 0.155, 0.559, '#e4b979', 16)
        l.ball([0, 3.935, 0], 0.058, '#ffda67', 10, 2)
        l.glow([0, 3.227, 0.129], 1.006, '#ffb456', 0.731)
      })
    }
  })
  return l
}
