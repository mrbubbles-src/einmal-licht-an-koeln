import { Group, Vector3 } from 'three'
import { souvenir } from './buttons.ts'
import { piece, type Lighting } from './felt.ts'
import { Loom, mix, origin, smooth, star, type Vec } from './loom.ts'
import type { PaperLetter } from './paper-letter.ts'

const progress = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
const cream = '#ffebbf'
const thread = '#a73f45'

// The sheet sits in the slot at z=0. The open flap rests behind it and
// the pocket stays in front as the sheet is pulled out by its top edge.
function pocket(light: Lighting) {
  const wool = new Loom()
  wool.box([0, 0, -0.087], [1.32, 0.816, 0.045], '#cc7654', 0.02, origin, 4)
  wool.patch(
    [
      [-0.636, 0.366],
      [-0.636, -0.374],
      [0.636, -0.374],
      [0.636, 0.366],
      [0, -0.082],
    ],
    0.032,
    cream,
    0.074,
    0.012,
    4
  )
  for (const sign of [-1, 1]) {
    const x = sign * 0.617
    wool.box([sign * 0.643, -0.009, -0.008], [0.038, 0.777, 0.169], '#f3bd83', 0.012)
    wool.bar([0, -0.081, 0.09], [x, 0.351, 0.09], 0.017, '#753953', 8)
    wool.bar([0.128 * sign, 0.001, 0.092], [x, -0.349, 0.092], 0.012, '#d08b60')
    wool.stitches([x, -0.351, 0.102], [x, 0.343, 0.102], 10, thread, 0.009)
  }
  wool.stitches([-0.61, -0.35, 0.101], [0.61, -0.35, 0.101], 17, thread, 0.01)
  return piece('Umschlag', wool, light).mesh
}

function flap(light: Lighting) {
  const wool = new Loom()
  wool.patch(
    [
      [-0.627, 0],
      [0.627, 0],
      [0, -0.496],
    ],
    0.024,
    '#ffe2a8',
    0,
    0.014,
    4
  )
  for (const sign of [-1, 1]) {
    const x = sign * 0.61
    wool.bar([0, -0.496, 0.019], [x, -0.012, 0.019], 0.017, '#743348', 8)
    wool.stitches([0, -0.443, 0.029], [x * 0.88, -0.024, 0.029], 9, thread, 0.01)
    wool.stitches([0, -0.448, -0.028], [x * 0.88, -0.024, -0.028], 9, thread, 0.009)
  }
  wool.spool([0, -0.384, 0.053], 0.116, 0.123, 0.06, '#be2446', 24, [Math.PI / 2, 0, 0])
  wool.hoop([0, -0.384, 0.087], 0.094, 0.009, '#ff7154')
  wool.at([0, -0.384, 0.09], origin, () => wool.patch(star(0.073, 4, 0.396), 0.009, '#ffd179', 0, 0.002, 4))
  return piece('Briefklappe', wool, light).mesh
}

// Each heart has its own lane, measured in the same units as its size.
// The outer hearts stay lower so the centre of the fan remains clear.
const flight = [
  [-0.341, 0.073, 0.055, 2.309],
  [-0.192, 0.292, 0.065, 2.26],
  [-0.009, 0.364, 0.078, 2.227],
  [0.174, 0.292, 0.061, 2.277],
  [0.331, 0.078, 0.056, 2.324],
]

export class WishPost {
  readonly root = new Group()
  private envelope = new Group()
  private flap: ReturnType<typeof flap>
  private hearts: ReturnType<typeof souvenir>[]
  constructor(light: Lighting) {
    this.flap = flap(light)
    this.envelope.add(pocket(light), this.flap)
    this.hearts = flight.map(() => souvenir(light, false))
    this.root.add(this.envelope, ...this.hearts)
  }

  update(
    t: number,
    seconds: number,
    at: (x: number, y: number, z?: number) => Vec,
    u: number,
    sheet: PaperLetter,
    hand: Vector3,
    scale: number
  ) {
    const arrive = progress(t, 1.901, 2.136)
    const open = progress(t, 2.098, 2.235)
    const leave = progress(t, 2.833, 3.02)
    const bob = 0.015 * Math.sin(1.22 * seconds)
    const size = mix(scale * 0.703 * progress(seconds, 30.23, 31.844), 0.293 * u, arrive)
    const base = new Vector3(
      ...at(0.016 * Math.sin(0.83 * seconds), -0.22 + bob + 0.17 * (1 - arrive), -0.147 * u)
    )
    base.lerp(hand, 1 - arrive)
    const mail = this.envelope
    mail.position.copy(base)
    mail.position.y -= leave * 0.35 * u
    mail.scale.setScalar(size * (1 - leave))
    mail.rotation.set(
      -0.116 + 0.046 * Math.sin(1.13 * seconds),
      0.091 * Math.cos(seconds),
      mix(-0.242, 0.161, progress(seconds, 32.29, 35.56)) * (1 - arrive) + 0.085 * Math.sin(0.97 * seconds)
    )
    // Roll the crease over the lip before it settles against the back.
    this.flap.rotation.x = -Math.PI * open
    this.flap.position.set(
      0,
      0.406 + 0.035 * Math.sin(Math.PI * open),
      0.149 - 0.236 * progress(open, 0.55, 1)
    )

    this.hearts.forEach((heart, i) => {
      const [x, y, radius, birth] = flight[i]
      const spread = progress(t, birth, birth + 0.243)
      const release = progress(t, 2.635 + 0.006 * i, 2.794 + 0.006 * i)
      heart.visible = spread > 0 && release < 1
      if (!heart.visible) return
      const phase = 1.45 * seconds + i * 1.87
      const start = new Vector3((i - 2) * 0.166, 0.162, 0)
        .multiplyScalar(size)
        .applyQuaternion(mail.quaternion)
        .add(base)
      const goal = at(
        x * (1 - 0.237 * release) + 0.014 * Math.sin(phase * 0.68),
        y + 0.019 * Math.sin(phase) + 0.105 * release
      )
      heart.position.set(
        mix(start.x, goal[0], spread),
        mix(start.y, goal[1], spread),
        u * (0.024 + 0.059 * i)
      )
      heart.scale.setScalar(u * radius * spread * (1 - release))
      heart.rotation.set(
        0.215 * Math.sin(phase),
        0.46 * Math.cos(phase * 0.79),
        -x + 0.224 * Math.cos(phase)
      )
    })

    // Hold the real, unfolded plane in the envelope. Clear the pocket first,
    // then bring it forward before scaling it up into the folding shot.
    const lift = progress(t, 2.663, 2.836)
    const free = progress(t, 2.817, 2.902)
    const loose = progress(t, 2.879, 3.02)
    const pos = new Vector3(0, 0.916 * lift, 0.64 * free)
      .multiplyScalar(size)
      .applyQuaternion(mail.quaternion)
      .add(base)
    const page = sheet.root
    page.position.lerp(pos, 1 - loose)
    page.scale.setScalar(mix(0.513 * size, page.scale.x, loose))
    page.quaternion.slerp(mail.quaternion, 1 - loose)
  }
}
