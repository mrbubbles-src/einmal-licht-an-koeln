import { Loom, type Vec, tau, origin, star, seed } from './loom.ts'
import { casement, gable } from './old-town.ts'
import { flat, ink, linen, pine, saffron } from './ornaments.ts'
import { lamp } from './riverside.ts'

const claret = '#a34045',
  brick = '#bc5d49',
  steel = '#315773'
export function malakoff() {
  const l = new Loom()
  l.at([-4.812, 0.016, 0.95], [0, 0.209, 0], () => {
    l.shade(0, 0, 1.04, 1.123, 0.859)
    l.box([0, 1.135, 0], [1.194, 2.273, 1.076], '#b65943', 0.043)
    for (const y of [0.123, 0.938, 1.92, 2.208]) {
      l.box([0, y, 0], [1.244, 0.113, 1.176], y > 2 ? linen : claret, 0.021)
    }
    for (let i = 0; i < 4; i++)
      l.at(origin, [0, (i * tau) / 4, 0], () => {
        const z = i % 2 ? 0.608 : 0.547
        for (const x of [-0.235, 0, 0.235]) {
          casement(l, x, 1.449, z, 0.121, 0.398)
          l.spool([x, 1.648, z + 0.013], 0.083, 0.084, 0.064, linen, 12, flat)
          l.spool([x, 1.645, z + 0.046], 0.056, 0.058, 0.022, saffron, 12, flat, 1)
          if (x !== 0) casement(l, x, 0.573, z, 0.123, 0.192)
        }
        l.stitches([-0.422, 1.918, z + 0.043], [0.422, 1.918, z + 0.043], 9, linen, 0.016)
        for (let j = 0; j < 5; j++)
          l.box([0.176 * (j - 2), 2.348, z - 0.023], [0.119, 0.228, 0.156], '#d87752', 0.021)
        l.spool([0.579, 1.304, 0.523], 0.149, 0.159, 2.61, brick, 14)
        for (const y of [0.161, 1.015, 2.319, 2.581])
          l.hoop([0.579, y, 0.523], 0.153, 0.038, linen, flat, 14)
        l.spool([0.579, 2.713, 0.523], 0.021, 0.199, 0.298, ink, 10)
        l.ball([0.579, 2.916, 0.523], 0.056, saffron, 7, 2)
        l.glow([0.579, 2.915, 0.521], 0.783, '#ffb13c', 0.686)
      })
    l.box([0, 0.323, 0.564], [0.284, 0.647, 0.095], ink, 0.032)
    l.spool([0, 0.692, 0.609], 0.151, 0.151, 0.056, ink, 20, flat)
    l.box([0, 0.346, 0.619], [0.204, 0.643, 0.039], pine, 0.012)
    l.box([0, 0.102, 0.724], [0.437, 0.182, 0.248], linen, 0.028)
    lamp(l, -0.777, 0.694, 0.436)
    lamp(l, 0.765, 0.697, 0.452)
    l.spool([0, 2.275, 0], 0.083, 0.391, 0.331, pine, 8)
    l.bar([0, 2.354, 0], [0, 3.055, 0], 0.019, ink)
    l.box([0.172, 2.908, 0], [0.337, 0.115, 0.023], '#ff5c51', 0.011)
    l.box([0.172, 2.809, 0], [0.337, 0.102, 0.023], linen, 0.011)
  })
  return l
}
export function cocoa() {
  const l = new Loom()
  l.at([-4.125, 0, -1.471], [0, 0.462, 0], () => {
    l.shade(0, 0, 1.529, 1.201, 0.771)
    for (const s of [-1, 1]) {
      l.at([s * 0.482, 0, -0.244], origin, () => {
        gable(l, 0.962, 1.207, 1.049, 0.628, '#d58d60', claret, true)
        for (const z of [-0.562, 0.557])
          l.at([0, 0, z], [0, z < 0 ? Math.PI : 0, 0], () => {
            for (const y of [0.346, 0.842])
              for (const x of [-0.198, 0.198]) casement(l, x, y, 0.013, 0.199, 0.278)
            casement(l, 0, 1.46, 0.089, 0.147, 0.206)
          })
      })
      l.at([s * 0.962, 0, -0.261], [0, (s * Math.PI) / 2, 0], () => {
        for (const y of [0.379, 0.862])
          for (const x of [-0.283, 0, 0.283]) casement(l, x, y, 0.004, 0.156, 0.248)
      })
    }
    // A stitched conservatory in front of the red customs house.
    l.box([0, 0.416, 0.578], [1.83, 0.816, 0.652], '#52a9a7', 0.041)
    l.ball([0, 0.805, 0.579], [0.922, 0.587, 0.352], '#68b4b0', 22)
    for (let k = 0; k < 14; k++) {
      const a = (k * tau) / 14
      const pt = (u: number): Vec => [
        0.932 * Math.sin(a) * Math.cos(u),
        0.814 + 0.587 * Math.sin(u),
        0.579 + 0.369 * Math.cos(a) * Math.cos(u),
      ]
      l.bar([0.929 * Math.sin(a), 0.04, 0.577 + 0.362 * Math.cos(a)], pt(0), 0.026, linen)
      l.cord(
        Array.from({ length: 11 }, (_, i) => pt((i * Math.PI) / 20)),
        0.02,
        linen,
        13
      )
    }
    for (const y of [0.137, 0.441, 0.807]) l.box([0, y, 0.917], [1.911, 0.032, 0.03], linen)
    for (let k = 0; k < 6; k++) {
      const x = (k - 2.5) * 0.291
      l.box([x, 0.312, 0.928], [0.162, 0.173, 0.033], '#fba35c', 0, origin, 1)
      if (k % 2 === 0) l.glow([x, 0.258, 0.981], 0.742, '#ff8641', 0.731)
    }
    l.at([0.248, 1.964, -0.332], [0, 0.016, -0.284], () => {
      l.box(origin, [0.588, 0.866, 0.119], '#562e35', 0.038)
      for (let i = 0; i < 6; i++)
        l.box(
          [((i % 2) - 0.5) * 0.263, (Math.floor(i / 2) - 1) * 0.269, 0.054],
          [0.239, 0.237, 0.075],
          '#914e42',
          0.043
        )
      l.box([0, -0.326, 0], [0.626, 0.371, 0.211], '#ee5460', 0.037)
      l.box([0, -0.158, 0.02], [0.641, 0.095, 0.208], saffron, 0.019)
      l.at([0, -0.328, 0.115], origin, () => l.patch(star(0.107), 0.018, linen))
    })
  })
  return l
}
export function stores() {
  const l = new Loom()
  l.at([-0.278, 0, 0.137], [0, -0.069, 0], () => {
    l.shade(0, 0, 2.46, 0.918, 0.766)
    for (let i = 0; i < 7; i++) {
      l.at([0.491 * (i - 3), 0, 0], origin, () => {
        const h = i === 3 ? 1.57 : 1.291
        gable(l, 0.497, h, 0.961, 0.429, i % 2 ? claret : brick, i % 2 ? ink : '#70415a')
        for (const s of [-1, 1])
          l.at([0, 0, s * 0.498], [0, s > 0 ? 0 : Math.PI, 0], () => {
            for (const x of [-0.105, 0.105]) {
              for (const y of [0.34, 0.687, 1.048]) casement(l, x, y, 0.005, 0.093, 0.194)
            }
            l.spool([0, h + 0.164, 0], 0.094, 0.096, 0.073, linen, 14, flat)
            l.spool([0, h + 0.164, 0.036], 0.061, 0.062, 0.047, saffron, 12, flat, 1)
            l.box([-0.224, h / 2, 0.016], [0.045, h, 0.064], '#e89155')
            l.box([0, h - 0.08, 0.009], [0.473, 0.047, 0.044], linen)
          })
      })
    }
    for (const s of [-1, 1])
      l.at([s * 1.729, 0, 0], [0, (s * Math.PI) / 2, 0], () => {
        for (const y of [0.38, 0.933])
          for (const x of [-0.246, 0, 0.246]) casement(l, x, y, 0.022, 0.12, 0.294)
      })
  })
  return l
}

function glass(
  l: Loom,
  center: Vec,
  w: number,
  d: number,
  h: number,
  n: number,
  tint: string,
  random: () => number
) {
  l.at(center, origin, () => {
    l.box(origin, [w, h, d], tint, 0.032)
    for (let j = 0; j < 4; j++)
      l.at(origin, [0, (j * tau) / 4, 0], () => {
        const width = j % 2 ? d : w,
          z = (j % 2 ? w : d) / 2
        const m = Math.max(2, Math.round(width / 0.224))
        l.box([0, 0, z], [width - 0.083, h - 0.094, 0.017], steel)
        for (let k = 0; k < n; k++) {
          const level = ((k + 0.5) / n - 0.5) * (h - 0.11)
          for (let i = 0; i < m; i++) {
            const x = ((i + 0.5) / m - 0.5) * (width - 0.067)
            const light = random() > 0.465
            const color = light
              ? ['#ffbf6a', '#ffe2a6', '#ffa45c'][Math.floor(random() * 3)]
              : k % 2
                ? '#347993'
                : '#4c8ca4'
            l.box(
              [x, level, z + 0.021],
              [(width - 0.075) / m - 0.035, (h - 0.172) / n - 0.043, 0.019],
              color,
              0,
              origin,
              light ? 1 : 0
            )
            if (light && i % 4 === 0) l.glow([x, level, z + 0.06], 0.646, '#ffa241', 0.288)
          }
          l.box(
            [0, level - (h - 0.108) / (2 * n), z + 0.033],
            [width - 0.019, 0.029, 0.036],
            k % 2 ? '#b7d5ce' : '#dae5d4'
          )
        }
        for (let i = 0; i < m; i += 3)
          l.box([(i * (width - 0.077)) / m - (width - 0.077) / 2, 0, z + 0.033], [0.029, h, 0.032], linen)
      })
  })
}
export function craneHouses() {
  const l = new Loom(),
    rnd = seed(4711)
  for (let i = 0; i < 3; i++) {
    const facade = ['#edeaca', '#c7d7e3', '#e6e2d2'][i],
      h = 2.647 + i * 0.246
    l.at([-2.36 + i * 2.013, 0, -2.962 + i * 0.413], [0, -0.357, 0], () => {
      l.shade(0, 0, 1.251, 1.109, 0.742)
      l.box([0, 0.103, 0], [1.676, 0.21, 1.095], ink, 0.065)
      glass(l, [-0.447, h / 2, 0], 0.828, 0.941, h, 9, facade, rnd)
      glass(l, [0.714, h / 2, 0], 0.253, 0.645, h, 9, '#73afb3', rnd)
      for (const s of [-1, 1]) {
        glass(l, [0, h + 0.524, s * 0.279], 1.948, 0.493, 1.066, 4, facade, rnd)
        l.box([0, h + 0.039, s * 0.282], [2.014, 0.112, 0.576], facade, 0.029)
        l.box([0, h + 1.062, s * 0.28], [2.018, 0.143, 0.57], facade, 0.032)
        l.stitches([-0.91, h + 1.061, s * 0.572], [0.91, h + 1.061, s * 0.572], 14, '#deaa68', 0.013)
        l.box([-0.824, h * 0.514, s * 0.503], [0.161, h, 0.07], facade, 0.018)
        l.box([0.945, h + 0.563, s * 0.542], [0.081, 1.032, 0.029], facade, 0.017)
        l.box([-0.844, h + 0.558, s * 0.542], [0.148, 1.051, 0.023], facade, 0.013)
        l.box([0.709, h * 0.507, s * 0.324], [0.075, h, 0.052], '#b5dfd7', 0.011)
        l.bar([-0.009, h - 0.25, s * 0.319], [0.244, h - 0.046, s * 0.319], 0.061, '#c6ddca', 7)
      }
      for (let k = 0; k < 4; k++) {
        l.box([-0.624 + 0.37 * k, h + 1.163, -0.21], [0.224, 0.073, 0.217], pine, 0.025)
      }
      l.ball([0.897, h + 1.155, 0.469], 0.048, '#f45141', 7, 2)
      l.glow([0.897, h + 1.184, 0.482], 0.693, '#ff4834', 0.744)
    })
  }
  return l
}
