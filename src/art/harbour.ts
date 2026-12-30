import { harbour as levels } from '../game/post.ts'
import type { World } from './city.ts'
import { Loom, type Vec, tau, origin, smooth, seed } from './loom.ts'
import { bright, bunting, ink, linen, pine, saffron, umbrella, flat, garland } from './ornaments.ts'
import { lamp, cushion, radius, tree } from './riverside.ts'
import { home } from './old-town.ts'
import { festoon, train } from './crossings.ts'
import { cocoa, craneHouses, malakoff, stores } from './warehouses.ts'
import {
  liftingCrane,
  cargo,
  redSail,
  sail,
  swingBridge,
  severin,
  bridgeOrigin,
  bridgeAngle,
} from './shipyard.ts'

const water = '#266981'
const shoreline: [number, number][] = [
  [-5.901, 1.574],
  [-5.631, 2.214],
  [-4.174, 2.451],
  [-4.067, -0.17],
  [-2.418, -0.12],
  [-2.347, 1.488],
  [0.982, 1.984],
  [2.571, 1.604],
  [2.539, 0.268],
  [2.637, -1.311],
  [2.788, -3.3],
  [2.938, -5.339],
]
function waterfront() {
  const l = new Loom(),
    rnd = seed(721)
  l.at([0, -0.116, 0], origin, () => cushion(l, water))
  const palette = ['#3c93aa', '#2d7891', '#419ba8', '#32889e', '#42a2ae', '#286c93']
  for (let i = 0; i < 120; i++) {
    const x = (i - 59.5) * 0.101,
      z = Math.sqrt((radius - 0.035) ** 2 - x * x)
    const points = Array.from({ length: 10 }, (_, k): Vec => [
      x + Math.sin(k * 2) * 0.027,
      -0.116 + Math.cos(i * 0.239 + k) * 0.009,
      ((2 * k) / 9 - 1) * z,
    ])
    l.cord(points, 0.058, palette[i % 6], 17, false, 3, 6)
  }
  for (let i = 0; i < 336; i++) {
    const a = tau * rnd(),
      r = 5.998 * Math.sqrt(rnd()),
      x = r * Math.sin(a),
      z = r * Math.cos(a)
    if (z < 1.967 && x < 2.8) continue
    l.ball(
      [x, -0.061, z],
      [0.046 + rnd() * 0.124, 0.01, 0.021],
      i % 6 === 0 ? '#ffe285' : '#88dce1',
      5,
      i % 6 === 0 ? 1 : 0
    )
  }
  const arc = Array.from({ length: 68 }, (_, i): [number, number] => {
    const a = 1.069 + ((3.405 - 1.069) * i) / 67
    return [6.069 * Math.cos(a), -6.069 * Math.sin(a)]
  })
  const land = [...shoreline, ...arc]
  l.at([0, -0.065, 0], flat, () => l.patch(land, 0.117, '#91aa83', 0, 0.013))
  for (let j = 0; j < shoreline.length - 1; j++) {
    const [x, z] = shoreline[j],
      [u, v] = shoreline[j + 1]
    l.bar([x, 0, z], [u, 0, v], 0.089, '#b07559', 8)
    l.bar([x, 0.079, z], [u, 0.079, v], 0.054, '#ffdb98', 7)
    l.stitches([x, 0.129, z], [u, 0.129, v], Math.ceil(Math.hypot(u - x, v - z) * 4), linen, 0.02)
  }
  for (const [x, z, r, i] of [
    [-5.52, -0.96, 0.331, 2],
    [-5.364, -1.773, 0.423, 1],
    [-5.649, 0.139, 0.31, 0],
    [-5.017, -2.496, 0.29, 5],
    [-4.282, -3.212, 0.44, 4],
    [-3.568, -4.019, 0.358, 2],
    [-2.377, -4.973, 0.293, 4],
    [-1.85, -5.204, 0.299, 5],
    [-0.29, -5.558, 0.361, 6],
    [1.227, -5.261, 0.339, 3],
    [2.191, -4.851, 0.322, 4],
    [-2.086, -0.67, 0.288, 3],
    [2.177, -0.518, 0.287, 4],
  ])
    tree(l, x, z, r, i)
  for (let k = 0; k < 6; k++)
    l.at(
      [-2.01 + k * 0.689, 0, -4.431 - 0.103 * Math.sin(k)],
      origin,
      () =>
        home(
          l,
          0,
          0,
          0.074,
          0.978 + 0.277 * (k % 2),
          k % 2 ? '#e98e75' : linen,
          k % 2 ? ink : '#a04750',
          k
        ),
      [0.779, 0.81, 0.82]
    )
  for (const [x, z] of [
    [-5.351, 2.039],
    [-4.388, 2.164],
    [-3.783, -0.401],
    [-2.848, -0.401],
    [-2.208, 0.921],
    [-1.576, 1.361],
    [0.91, 1.778],
    [2.45, -1.114],
    [2.53, -2.488],
    [2.661, -3.891],
  ]) {
    lamp(l, x, z, 0.482)
  }
  // Mooring dolphins, with a second landing at the foot of the bridge.
  for (let i = 0; i < 7; i++) {
    const z = 1.79 + i * 0.123
    l.box(
      [5.304, 0.019, z],
      [0.655 + 0.493 * (i < 4 ? 1 : 0), 0.132, 0.131],
      i % 2 ? '#cd946b' : '#9e654f',
      0.02
    )
  }
  for (const [x, z] of [
    [-4.359, 2.446],
    [-2.191, 1.558],
    [0.732, 1.984],
    [2.623, 1.531],
    [4.819, 1.912],
    [5.488, 2.541],
  ]) {
    l.spool([x, 0.094, z], 0.085, 0.102, 0.382, ink, 9)
    l.spool([x, 0.241, z], 0.101, 0.097, 0.083, linen, 9)
  }
  return l
}

function quay() {
  const l = new Loom()
  for (let i = 0; i < 17; i++)
    l.box([-1.337, 0.047, 1.46 + i * 0.105], [0.753, 0.117, 0.099], i % 3 ? '#bd7350' : '#de9561', 0.018)
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1]) {
      const x = -1.349 + s * 0.382,
        z = 1.757 + i * 0.668
      l.spool([x, 0.113, z], 0.066, 0.099, 0.439, ink, 9)
      l.hoop([x, 0.304, z], 0.054, 0.031, linen, flat, 12)
      l.ball([x, 0.356, z], 0.069, saffron, 7, 2)
      l.glow([x, 0.357, z], 0.769, '#ff9450', 0.85)
    }
  for (const s of [-1, 1]) {
    l.cord(
      [
        [-1.349 + s * 0.38, 0.262, 1.764],
        [-1.349 + s * 0.38, 0.182, 2.063],
        [-1.349 + s * 0.38, 0.262, 2.431],
        [-1.349 + s * 0.38, 0.182, 2.763],
        [-1.349 + s * 0.38, 0.262, 3.094],
      ],
      0.016,
      linen,
      20
    )
  }
  l.at([-0.173, 0.016, 1.263], [0, -0.076, 0], () => {
    for (let i = 0; i < 2; i++) {
      const x = -0.311 + i * 0.816
      l.shade(x, 0.067, 0.623, 0.445)
      umbrella(l, [x, 0.039, 0], i ? '#fb7958' : '#36a7ac')
      for (const s of [-1, 1]) {
        l.spool([x + s * 0.201, 0.066, 0.133], 0.081, 0.096, 0.129, ink, 7)
        l.ball([x + s * 0.201, 0.153, 0.133], [0.111, 0.048, 0.118], bright[i], 8)
      }
    }
    bunting(l, 0.155, -0.269, 0, 1.926, 1.013, 11)
  })
  for (let i = 0; i < 2; i++)
    l.box([-1.383, 0.185, 2.044 + i * 0.285], [0.332, 0.184, 0.236], i ? bright[1] : pine, 0.033)
  return l
}

function floatingLights() {
  const l = festoon()
  for (let i = 0; i < 16; i++) {
    const a = -0.972 + i * 0.123
    const x = Math.sin(a) * 5.418,
      z = Math.cos(a) * 5.512
    for (let k = 0; k < 6; k++) {
      const b = (tau * k) / 6
      l.ball(
        [x + 0.081 * Math.sin(b), -0.011, z + 0.081 * Math.cos(b)],
        [0.064, 0.041, 0.093],
        i % 2 ? '#f28285' : '#ffc975',
        7,
        0,
        [0.234, b, 0]
      )
    }
    l.ball([x, 0.054, z], [0.047, 0.113, 0.046], '#ffe086', 9, 2)
    l.glow([x, 0.07, z], 1.008, '#ff8722', 0.854)
    l.glow([x, -0.025, z + 0.21], 0.516, '#ffb347', 0.503)
  }
  garland(l, [-5.443, 0.593, 2.042], [-4.33, 0.589, 2.172], 0.139, 7)
  return l
}

function paperLight(i: number) {
  const l = new Loom()
  const color = ['#f46b48', '#ed5066', '#f49144'][i % 3]
  l.spool(origin, 0.115, 0.151, 0.323, color, 10, origin, 2)
  l.hoop([0, -0.161, 0], 0.139, 0.018, '#884249', flat, 10)
  l.hoop([0, 0.156, 0], 0.117, 0.012, saffron, flat, 10)
  l.ball([0, -0.155, 0], 0.067, '#ffe196', 7, 2)
  l.glow([0, -0.138, 0.054], 1.403, '#ff9625', 0.728)
  return l
}

export const harbour: World = {
  levels,
  base: [waterfront],
  landmarks: [
    [quay, [0.187, 1, 0.21], [-0.818, 0.481, 1.817], [-0.14, 0.582, 6.39], [1.8, 0.949, 1.13]],
    [sail, [0.013, 1, 0], [0.544, 0.863, 3.644], [-0.39, 0.33, 6.486], [0, 1.824, 0]],
    [swingBridge, [1, 0.03, 0], [-3.26, 0.42, 1.129], [-0.571, 0.568, 5.83], [2.42, 0.454, 0]],
    [malakoff, [0, 1, 0.1], [-4.82, 1.405, 0.99], [-0.424, 0.359, 6.601], [0, 2.671, 0]],
    [cocoa, [0.133, 1, 0], [-4.097, 1.129, -1.368], [1.03, 0.403, 5.398], [0.216, 2.021, 0]],
    [stores, [0.358, 1, 0.1], [-0.287, 0.866, 0.114], [0.117, 0.314, 6.269], [3.1, 1.412, 0]],
    [liftingCrane, [0.072, 1, 0.132], [1.486, 1.303, 1.926], [-0.098, 0.39, 6.576], [-1.38, 2.33, 1.24]],
    [severin, [0.174, 1, 0.021], [3.875, 1.946, 1.094], [0.06, 0.312, 7.943], [1.28, 3.61, 0.34]],
    [craneHouses, [0.178, 1, 0.022], [-0.32, 2.159, -2.3], [0.112, 0.276, 10.36], [3.79, 3.902, 1.15]],
    [floatingLights, [1, 0.1, 0], [0, 1.034, 0], [0.098, 0.431, 14.74], [11.8, 0, 0]],
  ],
  tracking(index, parts) {
    if (index === 1) {
      const { x, z } = parts[1].mesh.position
      return [x, 0.836, z]
    }
  },
  animate(put, parts) {
    const boat = parts[1].mesh
    const second = put('Jolle', redSail())
    const bridge = parts[2].mesh
    bridge.position.set(-3.265, 0.028, 1.106)
    const box = put('Last', cargo())
    const rope = new Loom()
    rope.bar(origin, [0, 1, 0], 0.013, ink)
    const wire = put('Seil', rope)
    const rail = put('Stadtbahn', train())
    rail.mesh.rotation.y = bridgeAngle
    // Launch from columns outside the flight path and the moving rigging.
    const launch = [
      [-5.702, -4.29],
      [-3.902, -6.331],
      [-1.721, -6.921],
      [0.076, 2.14],
      [0.721, -6.36],
      [3.214, -2.083],
      [5.231, -4.184],
    ]
    const glow = Array.from({ length: launch.length }, (_, i) => put('Laterne', paperLight(i)))
    return (built, t) => {
      boat.position.set(
        0.416 + Math.sin(0.236 * t) * 1.062,
        -0.037 + Math.sin(t * 1.72) * 0.027,
        3.717 + 0.217 * Math.sin(0.527 * t)
      )
      boat.rotation.set(
        0.029 * Math.cos(t * 2.08),
        0.204 + 0.259 * Math.sin(0.38 * t),
        0.023 * Math.sin(t * 1.605)
      )
      second.fill(smooth((built[1] - 0.52) / 0.48))
      second.mesh.position.set(
        -3.356 + 0.109 * Math.cos(t * 0.619),
        -0.041 + 0.014 * Math.sin(t * 1.88),
        3.161 + 0.154 * Math.sin(t * 0.395)
      )
      second.mesh.rotation.set(
        0.061 * Math.cos(t * 2.47),
        -0.451 + 0.085 * Math.sin(t * 0.42),
        0.038 * Math.sin(t * 1.51)
      )
      second.mesh.scale.setScalar(0.696)
      bridge.rotation.y =
        built[2] > 0.996 ? -1.42 * smooth((Math.sin(t * 0.417 - 0.798) + 0.128) * 1.76) : 0
      const lift = 0.724 + 0.206 * Math.sin(t * 0.906)
      box.fill(smooth((built[6] - 0.91) / 0.09))
      box.mesh.position.set(1.065, lift, 2.81)
      box.mesh.rotation.y = t * 0.295
      wire.mesh.visible = box.mesh.visible
      wire.mesh.position.set(1.065, lift + 0.354, 2.81)
      wire.mesh.scale.y = 2.478 - lift - 0.354
      const tx = (((t * 0.162 + 0.45) % 1) - 0.5) * 4.684
      const scale = smooth((2.314 - Math.abs(tx)) / 0.922)
      rail.fill(built[7] > 0.989 ? scale : 0)
      rail.mesh.scale.setScalar(Math.max(scale * 0.967, 0.001))
      rail.mesh.position.set(
        bridgeOrigin[0] + tx * Math.cos(bridgeAngle),
        0.918,
        bridgeOrigin[2] - tx * Math.sin(bridgeAngle)
      )
      for (const [i, light] of glow.entries()) {
        const u = (i * 0.417 + t * 0.048) % 1,
          f = smooth((built[9] - 0.714) / 0.285) * smooth(Math.min(u, 1 - u) * 7.4)
        light.mesh.visible = f > 0.01
        light.mesh.scale.setScalar(Math.max(f, 0.001))
        light.mesh.position.set(
          launch[i][0] + Math.sin(t * 0.731 + i * 2) * 0.168,
          0.615 + 4.917 * u,
          launch[i][1] + Math.sin(t * 0.19 + i) * 0.172
        )
        light.mesh.rotation.z = Math.sin(t * 0.927 + i) * 0.197
      }
    }
  },
}
