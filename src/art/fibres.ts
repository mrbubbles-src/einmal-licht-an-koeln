import { BufferGeometry, Float32BufferAttribute, LineSegments, Mesh, ShaderMaterial, Vector3 } from 'three'
import { seed, type Patch, V } from './loom.ts'

// Low soft shadows sit on the cloth directly beneath each sewn piece.
// Batch them separately so they can be composited with the travelling light.
export function contact(patches: Patch[], stitched: { value: number }) {
  const pos: number[] = [],
    uv: number[] = [],
    opacity: number[] = [],
    index: number[] = []
  for (const { p, side, back, alpha } of patches) {
    const base = pos.length / 3
    for (const [a, b] of [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
    ]) {
      const corner = V(p).addScaledVector(V(side), a).addScaledVector(V(back), b)
      pos.push(...corner.toArray())
      uv.push(a, b)
      opacity.push(alpha)
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geo.setAttribute('dark', new Float32BufferAttribute(opacity, 1))
  geo.setIndex(index)
  const m = new Mesh(
    geo,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { stitched },
      vertexShader: `
      attribute float dark;
      varying vec3 v;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        v=vec3(uv,dark);
      }`,
      fragmentShader: `
      uniform float stitched;
      varying vec3 v;
      void main(){
        float r=dot(v.xy,v.xy);
        float darkness=(1.-smoothstep(.0,.94,r))*v.z*smoothstep(.0,.47,stitched);
        gl_FragColor=vec4(.084,.033,.116,darkness);
      }`,
    })
  )
  m.renderOrder = -2
  return m
}

type Cut = {
  uStart: { value: number }
  uSlope: { value: Vector3 }
  uSpan: { value: number }
  uStitch: { value: number }
}

// Seed short fibres on the outside of real mesh triangles in proportion
// to area. The loose ends catch light, most visibly along a silhouette.
export function wisps(source: BufferGeometry, uniforms: Cut, density: number) {
  const indices = source.index
  if (!indices) return
  const { position, normal, color, finish } = source.attributes
  const rng = seed(956 + position.count)
  const a = new Vector3(),
    u = new Vector3(),
    v = new Vector3(),
    side = new Vector3()
  const p = new Vector3(),
    tip = new Vector3(),
    n = new Vector3()
  const pos: number[] = [],
    rgb: number[] = []
  for (let i = 0; i < indices.count; i += 3) {
    const j = indices.getX(i)
    if (finish.getX(j) > 0 && finish.getX(j) < 3.5) continue
    a.fromBufferAttribute(position, j)
    u.fromBufferAttribute(position, indices.getX(i + 1)).sub(a)
    v.fromBufferAttribute(position, indices.getX(i + 2)).sub(a)
    const area = side.crossVectors(u, v).length() * 0.5
    const count = Math.floor(area * density + rng())
    if (!count) continue
    n.fromBufferAttribute(normal, j)
    if (n.y < -0.78) continue
    for (let k = 0; k < count; k++) {
      const b = Math.sqrt(rng()),
        c = rng()
      p.copy(a)
        .addScaledVector(u, b * c)
        .addScaledVector(v, b * (1 - c))
      side.set(rng() - 0.5, rng() - 0.5, rng() - 0.5)
      const length = 0.021 + 0.069 * rng() ** 2
      tip
        .copy(p)
        .addScaledVector(n, length * 0.58)
        .addScaledVector(side, length * 1.52)
      pos.push(p.x, p.y, p.z, tip.x, tip.y, tip.z)
      const h = 0.63 + rng() * 0.526
      const r = color.getX(j) * h,
        g = color.getY(j) * h,
        bl = color.getZ(j) * h
      rgb.push(r, g, bl, r + 0.123, g + 0.078, bl + 0.058)
    }
  }
  if (!pos.length) return
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setAttribute('tint', new Float32BufferAttribute(rgb, 3))
  const mat = new ShaderMaterial({
    uniforms: { ...uniforms },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 tint;
      varying vec3 vTint;
      varying float alive;
      uniform vec3 uSlope;
      uniform float uStart,uSpan,uStitch;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        alive= uStitch < (dot(position,uSlope)-uStart)/uSpan && uStitch<1.?0.:1.;
        vTint=tint;
      }`,
    fragmentShader: `
      varying vec3 vTint;
      varying float alive;
      void main(){
        gl_FragColor=vec4(vTint,.352*alive);
        #include <colorspace_fragment>
      }`,
  })
  const hair = new LineSegments(geo, mat)
  hair.renderOrder = -1
  return hair
}
