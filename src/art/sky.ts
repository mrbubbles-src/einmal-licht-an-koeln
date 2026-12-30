import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  Vector3,
} from 'three'
import { Loom, star, seed, tau, origin } from './loom.ts'
import { piece, type Lighting } from './felt.ts'

function moon() {
  const l = new Loom()
  const shape = new Shape()
  shape.moveTo(0.32, 0.68)
  shape.bezierCurveTo(-0.45, 1.04, -1.02, 0.16, -0.519, -0.46)
  shape.bezierCurveTo(-0.22, -0.86, 0.531, -0.767, 0.693, -0.209)
  shape.bezierCurveTo(0.077, -0.455, -0.307, 0.442, 0.32, 0.68)
  l.shape(shape, 0.177, '#ffc35c', 0, 0.055, 4)
  const knots = shape.getSpacedPoints(73)
  for (let i = 0; i < knots.length - 1; i += 2) {
    const p = knots[i],
      q = knots[i + 1]
    l.bar(
      [p.x * 0.977 - 0.045, p.y * 0.98, 0.15],
      [q.x * 0.977 - 0.045, q.y * 0.98, 0.15],
      0.014,
      '#ffe29b',
      5,
      4
    )
  }
  l.hoop([-0.155, 0.81, 0], 0.081, 0.018, '#ffb35c')
  return l
}
function sparkle() {
  const l = new Loom(),
    points = star(0.412, 5, 0.563)
  l.patch(points, 0.133, '#ffb438', 0, 0.059, 4)
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i],
      [u, v] = points[(i + 1) % points.length]
    l.stitches([x * 0.907, y * 0.907, 0.13], [u * 0.907, v * 0.907, 0.13], 2, '#fff2b0', 0.012)
  }
  l.hoop([0, 0.489, 0], 0.063, 0.014, '#ffe4a4')
  return l
}
function cloud(rng: () => number) {
  const l = new Loom()
  const clouds = [
    [-1, 0.044, 0.396],
    [-0.511, 0.2, 0.607],
    [0.104, 0.356, 0.828],
    [0.701, 0.131, 0.553],
    [1.098, 0.023, 0.352],
  ]
  for (const [x, y, r] of clouds) {
    l.ball([x, y, 0.011], [r, r * 0.851, r * 0.68], '#f4cccd', 21)
    for (let i = 0; i < 27; i++) {
      const a = (i / 27) * tau,
        s = (0.149 + rng() * 0.187) * r
      l.ball(
        [x + Math.cos(a) * r * 0.792, y + Math.sin(a) * r * 0.648, r * (rng() * 0.401)],
        s,
        '#f1c7d5',
        9
      )
    }
  }
  return l
}

export function lights(scene: Scene) {
  const sun = new DirectionalLight('#ffe3b9', 2.24)
  sun.position.set(-4, 6, 5)
  scene.add(new HemisphereLight('#ffe6ff', '#c797bf', 1.7), sun)
}

// An orthographic stage behind the city holds the hanging mobile.
// Screen coordinates for all mobiles are measured from the top left.
export class Sky {
  scene = new Scene()
  camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 65)
  private decor: { x: number; y: number; mesh: Mesh; scale: number; kind: string; rope?: Mesh }[] = []
  private tint = { value: 0 }
  private district = { value: 0 }
  private light: Lighting
  width = 1
  height = 1
  constructor(light: Lighting) {
    this.light = light
    this.camera.position.z = 30
    const rng = seed(5933)
    const scene = this.scene
    lights(scene)
    const sky = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { ...light, playing: this.tint, district: this.district },
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 v;
        void main(){v=uv; gl_Position=vec4(position.xy,.9999,1.);}`,
        fragmentShader: `
        varying vec2 v;
        uniform sampler2D uFibre;
        uniform float uDusk,playing,district;
        void main(){
          float t=1.-v.y;
          float d=distance((v-vec2(.66,.407))*vec2(.89,1.19),vec2(0.));
          float pool=1.-smoothstep(.0,.728,d);
          vec3 midnight=mix(vec3(.071,.064,.175),vec3(.308,.201,.424),pool);
          midnight+=vec3(.397,.207,.135)*pow(pool,1.7);
          vec3 morning=mix(vec3(.314,.572,.772),vec3(1.,.748,.554),pool*.96);
          if(district>.5 && district<1.5){
            morning=mix(vec3(.544,.432,.717),vec3(1.,.817,.531),pool*.96);
            midnight=mix(vec3(.112,.051,.172),vec3(.454,.111,.296),pool);
            midnight+=vec3(.386,.237,.153)*pow(pool,1.93);
          }else if(district>1.5){
            morning=mix(vec3(.219,.634,.766),vec3(.993,.808,.622),pool*.95);
            midnight=mix(vec3(.049,.084,.198),vec3(.083,.358,.452),pool);
            midnight+=vec3(.216,.318,.202)*pow(pool,2.1);
          }
          vec3 col=mix(morning,midnight,uDusk);
          col+=.062*vec3(.7,.5,1.)*sin(t*3.141);
          col-=vec3(.052,.031,.066)*smoothstep(.71,1.,t);
          float cloth=texture2D(uFibre,v*vec2(2.85,1.83),-.86).r-.5;
          float grain=fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711,.00583))))-.5;
          col+=cloth*.091+grain*.027;
          col*=1.-playing*.056;
          gl_FragColor=vec4(col,1.);
        }`,
      })
    )
    sky.frustumCulled = false
    sky.renderOrder = -200
    scene.add(sky)
    const newProp = (kind: string, x: number, y: number, scale: number, l: Loom, hang = false) => {
      const m = piece(kind, l, light).mesh
      m.castShadow = m.receiveShadow = false
      scene.add(m)
      let rope: Mesh | undefined
      if (hang) {
        const line = new Loom()
        line.bar([0, 0, 0], [0, 1, 0], 0.008, '#f5c28b', 6, 4)
        rope = piece('Schnur', line, light).mesh
        scene.add(rope)
      }
      this.decor.push({ kind, x, y, scale, mesh: m, rope })
    }
    newProp('moon', 0.822, 0.194, 1.193, moon(), true)
    for (const [x, y, s] of [
      [0.054, 0.118, 0.63],
      [0.337, 0.079, 0.436],
      [0.759, 0.12, 0.527],
      [0.927, 0.313, 0.719],
      [0.894, 0.163, 0.383],
    ])
      newProp('star', x, y, s, sparkle(), true)
    for (const [x, y, s] of [
      [-0.023, 0.591, 0.922],
      [0.487, 0.406, 0.65],
      [0.987, 0.507, 0.942],
      [0.799, 0.413, 0.59],
      [0.197, 1.045, 1.45],
      [0.945, 0.969, 1.326],
    ])
      newProp('cloud', x, y, s, cloud(rng))
    const dots = new Loom()
    for (let i = 0; i < 288; i++) {
      const x = rng() * 24,
        y = rng() * 14,
        r = 0.005 + 0.017 * rng() ** 4
      const color = i % 4 ? '#ffe9b5' : '#e9b5aa'
      if (i % 11 === 0)
        dots.at([x, y, 0], origin, () =>
          dots.patch(star(0.044 + rng() * 0.05, 4, 0.28), 0.012, color, 0, 0, 2)
        )
      else dots.ball([x, y, 0], r, color, 5, 2)
      if (i % 4 === 0) dots.glow([x, y, 0.034], r * 28 + 1, '#ffbc64', 0.319)
    }
    newProp('dots', 0, 1, 1, dots)
  }
  resize(w: number, h: number) {
    const s = Math.min(w / 14, h / 12)
    this.width = w / s
    this.height = h / s
    Object.assign(this.camera, { left: 0, right: this.width, top: this.height, bottom: 0 })
    this.camera.updateProjectionMatrix()
  }
  update(t: number, playing: boolean, finale: boolean, district: number) {
    this.district.value = district
    this.tint.value = playing ? 1 : 0
    const w = this.width,
      h = this.height
    const phone = w / h <= 1.04
    for (const { mesh, kind, x, y, scale, rope } of this.decor) {
      const phase = t * 0.53 + x * 31.4
      if (kind === 'dots') {
        mesh.position.set(0, 0, -12)
        mesh.scale.set(w / 24, h / 14, 1)
        mesh.visible = this.light.uDusk.value > 0.22
      } else if (kind === 'cloud') {
        mesh.position.set(
          w * x + Math.sin(phase * 0.36) * 0.38,
          h * (1 - y) + Math.sin(phase * 0.56) * 0.093,
          -3
        )
        mesh.scale.setScalar(scale)
        mesh.rotation.y = 0.061 * Math.cos(phase)
        mesh.visible =
          (!phone || x < 0.1 || x > 0.9) && (!playing || x > 0.9) && (!finale || x < 0.1 || x > 0.9)
      } else {
        const isMoon = kind === 'moon'
        const px = isMoon && (phone || district === 2) ? 0.898 : x
        const py = phone && isMoon ? 0.239 : isMoon && innerHeight < 495 ? 0.251 : y
        const size = phone ? scale * 0.87 : scale
        mesh.position.set(w * px + Math.sin(phase) * 0.046, h * (1 - py), 0)
        mesh.scale.setScalar(size)
        mesh.rotation.z = Math.sin(phase) * 0.092 + (isMoon ? -0.275 : 0.19 * Math.cos(x * 61))
        mesh.rotation.y = 0.182 * Math.cos(phase)
        mesh.visible =
          (!phone || x < 0.2 || isMoon) && (!playing || x > 0.85) && (!finale || x < 0.11 || x > 0.87)
        if (rope) {
          const p = new Vector3(isMoon ? -0.15 : 0, isMoon ? 0.87 : 0.525, 0)
          p.applyEuler(mesh.rotation).multiplyScalar(size).add(mesh.position)
          rope.position.copy(p)
          rope.scale.y = h - p.y + 1
          rope.visible = mesh.visible
        }
      }
    }
  }
}
