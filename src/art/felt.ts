import {
  LineSegments,
  type Object3D,
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  Points,
  RepeatWrapping,
  ShaderMaterial,
  Vector3,
} from 'three'
import { Loom, seed, type Vec } from './loom.ts'
import { wisps, contact } from './fibres.ts'

// A seamless height field made of short fibres. At a distance the mipmaps
// collapse to soft mottling. Close up the nap is visible on the cut edges.
export function makeFelt() {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  const rng = seed(9472)
  const pixels = c.createImageData(size, size)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = Math.round((rng() + rng()) * 116 + 12)
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = n
    pixels.data[i + 3] = 255
  }
  c.putImageData(pixels, 0, 0)
  c.lineCap = 'round'
  for (let i = 0; i < 22000; i++) {
    const x = rng() * size,
      y = rng() * size,
      a = rng() * 6.2832
    const l = 3 + rng() ** 2 * 27,
      dx = Math.cos(a) * l,
      dy = Math.sin(a) * l
    c.lineWidth = 0.4 + rng() * 1.25
    c.strokeStyle = rng() > 0.5 ? '#ffffff' : '#000000'
    c.globalAlpha = 0.1 + rng() * 0.52
    const bend = rng() - 0.5
    for (const ox of [0, x < 35 ? size : x > size - 35 ? -size : NaN]) {
      if (!Number.isFinite(ox)) break
      for (const oy of [0, y < 35 ? size : y > size - 35 ? -size : NaN]) {
        if (!Number.isFinite(oy)) break
        c.beginPath()
        c.moveTo(x + ox, y + oy)
        c.quadraticCurveTo(
          x + ox + dx * 0.5 + dy * bend,
          y + oy + dy * 0.5 - dx * bend,
          x + ox + dx,
          y + oy + dy
        )
        c.stroke()
      }
    }
  }
  const map = new CanvasTexture(canvas)
  map.wrapS = map.wrapT = RepeatWrapping
  return map
}

export function createLight() {
  return {
    uFibre: { value: makeFelt() },
    uThread: { value: new Color(0xfa4a49) },
    uDusk: { value: 1 },
    uLightRadius: { value: -1 },
    uTime: { value: 0 },
    uPixelScale: { value: 65 },
  }
}
export type Lighting = ReturnType<typeof createLight>

// These coordinates are shared by the construction edge and the window halos.
const weft = `
uniform vec3 uSlope;
uniform float uStart;
uniform float uSpan;
uniform float uStitch;
uniform float uLightRadius;
float windowLight(vec3 p) {
  // Mia calls out. The first windows to light up are at the Fish Market.
  if(uLightRadius<0.)return 1.;
  float distanceToMarket=length(p-vec3(-3.28,.84,1.42));
  return smoothstep(.0,.68,uLightRadius-distanceToMarket);
}
float wovenAt(vec3 p) {
  return (dot(p, uSlope)-uStart) / uSpan;
}`

const declarations = `
varying vec3 vLoom;
varying vec3 vFeltNormal;
varying float vFinish;
`
const fibre = `
vec3 cover=abs(normalize(vFeltNormal));
cover *= cover;
vec3 p = vLoom*0.39;
float fleck = dot(cover,vec3(texture2D(uFibre,p.zy,-0.75).r,
 texture2D(uFibre,p.xz,-0.75).r, texture2D(uFibre,p.xy,-0.75).r)) - 0.502;
float tuft = texture2D(uFibre,(p.xy+p.zy*vec2(0.55,0.8)+p.zx*.26)*.23,-.5).r-.5;
float rim = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.1);
float edge = 2.;
if (uStitch<1.) {
  float h = wovenAt(vLoom);
  // Each emerging row winds over the actual walls, turrets and windows.
  float row = h*uSpan*13.+sin(vLoom.x*7.+vLoom.z*4.)*.071;
  float flutter = sin(uTime*2.7+vLoom.x*3.1+vLoom.z*5.)*.003;
  edge = uStitch*1.034 - .017 - h + flutter;
  if (edge < 0.) {
    float gap = -edge*uSpan;
    float yarn = abs(fract(row)-.5);
    float width = .465 * (1.-smoothstep(.0,.37,gap));
    if(gap>.33 || yarn>width || uStitch<.007)discard;
    edge = -.01-yarn;
  }
}
vec3 nap = outgoingLight;
nap *= mix(vec3(1.),vec3(.883,.878,1.121),uDusk);
nap *= .97 + .038 * sin(18.*vLoom.y+vLoom.z*3.+tuft);
nap *= max(.18,1.+fleck*.925+tuft*.47);
nap += (vec3(.105,.066,.08)+diffuseColor.rgb*.28)*rim*(.85+1.6*fleck);
if (vFinish > .5 && vFinish < 1.5) {
  float flicker = 0.96 + .04 * sin(uTime*1.7+vLoom.x*7.+vLoom.y);
  nap = mix(nap*.38+diffuseColor.rgb*.26, diffuseColor.rgb*flicker*1.32+vec3(.21,.062,.015),uDusk);
  nap = mix(vec3(.067,.043,.082),nap,windowLight(vLoom));
}
if (vFinish>1.5 && vFinish<2.5) {
  nap = mix(nap,diffuseColor.rgb*1.32+vec3(.16,.047,.016),.52+.42*uDusk);
}
if(vFinish>2.5 && vFinish<3.5) {
  float lanes=sin(vLoom.x*82.+vLoom.z*9.+sin(vLoom.z*2.)*4.);
  float light=sin(vLoom.z*18.+sin(vLoom.x*5.-uTime*.68)*2.8+uTime*1.55);
  nap = nap*(.99+.13*lanes+.1*light)+vec3(.015,.05,.10)*(.65+.25*light);
}
if (vFinish>3.5) nap = mix(nap,diffuseColor.rgb*(1.+fleck*.28),.825);
if (edge<0.) {
  float twist=.8+.2*sin(dot(vLoom,vec3(90.,11.,76.)));
  nap=mix(uThread*1.27,uThread*1.12+vec3(.39,.397,.206),.64+.36*sin(vLoom.y*17.));
  nap*=twist*(1.+edge*1.7);
} else if (edge<.075) {
  float band = clamp(1.-edge*15.,0.,1.);
  float curl = .68+.32*cos(vLoom.y*145.+vLoom.x*2.);
  nap = mix(nap, uThread*curl,band);
  nap += (uThread+vec3(.48,.507,.212))*(1.-smoothstep(.0,.017,edge));
}
outgoingLight = nap;
`

export function piece(name: string, loom: Loom, light: Lighting, slope: Vec = [0, 1, 0]) {
  const g = loom.build()
  const direction = new Vector3(...slope).normalize()
  const pos = g.getAttribute('position')
  let min = Infinity,
    max = -Infinity
  const v = new Vector3()
  for (let i = 0; i < pos.count; i++) {
    const h = v.fromBufferAttribute(pos, i).dot(direction)
    min = Math.min(min, h)
    max = Math.max(max, h)
  }
  const uniforms = {
    ...light,
    uSlope: { value: direction },
    uStart: { value: min },
    uSpan: { value: Math.max(0.001, max - min) },
    uStitch: { value: 1 },
  }
  const mat = new MeshLambertMaterial({ vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      declarations +
      'attribute float finish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vLoom=position; vFeltNormal=normal; vFinish=finish;`
      )
    shader.fragmentShader =
      declarations +
      weft +
      'uniform sampler2D uFibre; uniform vec3 uThread; uniform float uDusk; uniform float uTime;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', fibre + '\n#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => 'needlefelt-v1'
  const mesh = new Mesh(g, mat)
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  if (loom.glows.length) {
    const halos = new BufferGeometry()
    halos.setAttribute(
      'position',
      new Float32BufferAttribute(
        loom.glows.flatMap((glow) => glow.pos),
        3
      )
    )
    halos.setAttribute(
      'hue',
      new Float32BufferAttribute(
        loom.glows.flatMap((glow) => new Color(glow.color).multiplyScalar(glow.strength).toArray()),
        3
      )
    )
    halos.setAttribute(
      'diameter',
      new Float32BufferAttribute(
        loom.glows.map((glow) => glow.size),
        1
      )
    )
    const haloMat = new ShaderMaterial({
      uniforms,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      vertexShader: `${weft}
        uniform float uDusk, uPixelScale;
        attribute vec3 hue;
        attribute float diameter;
        varying vec3 vHue;
        void main(){
          vec4 view=modelViewMatrix*vec4(position,1.);
          view.z+=.06;
          gl_Position=projectionMatrix*view;
          gl_PointSize=diameter*uPixelScale*length(modelMatrix[0].xyz);
          vHue=hue*uDusk*windowLight(position)*smoothstep(-.006,.025,uStitch*1.07-wovenAt(position));
        }`,
      fragmentShader: `
        varying vec3 vHue;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          if(r>1.) discard;
          gl_FragColor=vec4(vHue,pow(max(0.,1.-r),2.6));
        }`,
    })
    mesh.add(new Points(halos, haloMat))
  }
  if (loom.patches.length) mesh.add(contact(loom.patches, uniforms.uStitch))
  if (
    [
      'Rhein',
      'Veedel',
      'market',
      'martin',
      'bridge',
      'rose',
      'spires',
      'venlo',
      'garden',
      'spa',
      'mosque',
      'helios',
      'cranes',
      'cocoa',
      'silos',
      'malakoff',
      'cloud',
      'star',
      'moon',
    ].includes(name)
  ) {
    const fuzz = wisps(g, uniforms, name === 'Rhein' ? 26 : 78)
    if (fuzz) mesh.add(fuzz)
  }
  return {
    mesh,
    stitch: uniforms.uStitch,
    fill(f: number) {
      mesh.visible = f > 0
      mesh.castShadow = f >= 1
      uniforms.uStitch.value = f
    },
  }
}

export type Piece = ReturnType<typeof piece>

export function discard(group: Object3D) {
  group.traverse((mesh) => {
    if (mesh instanceof Mesh || mesh instanceof Points || mesh instanceof LineSegments) {
      mesh.geometry.dispose()
      if (Array.isArray(mesh.material)) mesh.material.forEach((material) => material.dispose())
      else mesh.material.dispose()
    }
  })
  group.clear()
  group.removeFromParent()
}
