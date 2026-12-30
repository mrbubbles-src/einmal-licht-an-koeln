import { oldTown } from '../game/levels.ts'
import { smooth } from './loom.ts'
import type { Piece } from './felt.ts'
import type { World } from './city.ts'
import { landscape, center } from './riverside.ts'
import { cathedral, fishMarket, martin, village } from './old-town.ts'
import {
  angle,
  bridge,
  cablePoint,
  cotton,
  crossing,
  fair,
  festoon,
  gondola,
  skyride,
  steamer,
  tower,
  train,
  wheel,
  wheelCenter,
} from './crossings.ts'

const landmarks = [
  [fishMarket, [-0.11, 1, -0.28], [-2.78, 1.08, 1.264], [-0.351, 0.565, 8.2], [-3.26, 1.6, 0]],
  [steamer, [0.34, 1, 0.22], [-0.074, 0.44, 3.55], [0.43, 0.628, 6.6], [0, 0.68, 0]],
  [martin, [-0.11, 1, 0.08], [-3.83, 1.98, -0.72], [-0.14, 0.359, 7.36], [0, 3.35, 0]],
  [bridge, [0.42, 1, 0.05], [2.12, 0.96, -0.035], [0.258, 0.413, 8.4], [4.7, 0.76, 0]],
  [fair, [0, 1, 0.16], wheelCenter, [-0.312, 0.321, 6.6], [0, 2, 0]],
  [tower, [0.04, 1, 0], [-4.442, 2.1, -2.945], [-0.669, 0.343, 7.75], [0, 4.36, 0]],
  [skyride, [0.46, 1, 0], [2.776, 1.983, -1.36], [0.696, 0.412, 8.1], [3.96, 1.1, 3.55]],
  [() => cathedral(false), [-0.17, 1, 0.12], [-1.27, 1.374, -1.012], [-0.498, 0.267, 6.91], [0, 2.53, 0]],
  [() => cathedral(true), [0.14, 1, 0.03], [-1.22, 3.78, -1.12], [-0.381, 0.233, 8.8], [0, 3.3, 0]],
  [festoon, [1, 0.1, 0], [0, 1.034, 0], [0, 0.411, 14.75], [11.8, 0, 0]],
] satisfies World['landmarks']

export const altstadt: World = {
  levels: oldTown,
  landmarks,
  base: [landscape, village],
  tracking(index, parts) {
    if (index === 1) {
      const { x, y, z } = parts[1].mesh.position
      return [x, y + 0.27, z]
    }
  },
  animate(put, parts) {
    const steam: Piece[] = []
    for (let i = 0; i < 5; i++) {
      const puff = put('Watte', cotton())
      puff.mesh.castShadow = puff.mesh.receiveShadow = false
      parts[1].mesh.add(puff.mesh)
      steam.push(puff)
    }
    const rail = put('Zug', train())
    const circle = put('Rad', wheel())
    const cart = put('Gondel', gondola())
    circle.mesh.position.set(...wheelCenter)
    circle.mesh.rotation.order = 'YXZ'
    circle.mesh.rotation.y = -0.225
    rail.mesh.rotation.y = angle
    cart.mesh.rotation.y = -0.516

    return (built, t) => {
      const boat = parts[1].mesh
      const z = 3.48 + Math.sin(t * 0.284) * 1.432
      boat.position.set(center(z), 0.107 + 0.021 * Math.sin(t * 2.67), z)
      boat.rotation.y = -1.98 + 0.088 * Math.cos(t * 0.616)
      boat.rotation.x = 0.04 * Math.sin(t * 1.927)
      boat.scale.set(1.808, 1.039, 1)
      for (const [i, puff] of steam.entries()) {
        const u = (t * 0.596 + i / steam.length) % 1
        const size = (0.059 + 0.081 * u) * Math.sin(Math.PI * u) ** 0.54
        const m = puff.mesh
        m.visible = built[1] > 0.997
        m.scale.set(size * 0.64, size, size)
        m.position.set(
          -0.138 - 0.268 * u * u,
          0.731 + 0.615 * u,
          (i % 2 ? 0.13 : -0.13) + Math.sin(t * 1.3 + u * 3) * u * 0.096
        )
        m.rotation.z = u * 1.373
      }
      circle.fill(built[4])
      circle.mesh.rotation.z = t * 0.117
      cart.fill(smooth((built[6] - 0.83) / 0.17))
      cart.mesh.position.set(...cablePoint(0.491 + Math.sin(t * 0.393) * 0.416))
      cart.mesh.rotation.z = 0.058 * Math.sin(t * 1.37)
      const phase = t * 0.073 + 0.44
      const tx = ((phase % 1) - 0.5) * 6.66
      const size = smooth((3.33 - Math.abs(tx)) / 0.955)
      rail.fill(built[3] > 0.989 ? size : 0)
      rail.mesh.scale.setScalar(Math.max(size, 0.001))
      rail.mesh.position.set(crossing[0] + tx * Math.cos(angle), 0.759, crossing[2] - tx * Math.sin(angle))
    }
  },
}
