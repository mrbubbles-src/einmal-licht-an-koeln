// Render the 30 illustrations from our own models. This is an authoring tool,
// never run at page load or during a production build.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { levels, perDistrict } from '../src/game/levels.ts'

const destination = resolve(process.argv[2] ?? 'src/ui/prints')
const width = 540,
  height = 324
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false, hmr: false, watch: null },
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true, include: ['three'] },
})
await server.listen()
let browser
try {
  await mkdir(destination, { recursive: true })
  browser = await chromium.launch({ args: ['--enable-gpu', '--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
  page.on('pageerror', console.error)
  await page.route('**/__camera.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><canvas></canvas>' })
  )
  await page.goto(server.resolvedUrls.local[0] + '__camera.html')
  await page.evaluate(async () => {
    const { Stage } = await import('/src/art/stage.ts')
    window.studio = new Stage(document.querySelector('canvas'))
  })
  for (const [index, level] of levels.entries()) {
    const art = await page.evaluate(
      async ({ index, perDistrict, width, height }) => {
        const { levelView } = await import('/src/art/city.ts')
        const { city, sky, renderer, light } = window.studio
        const area = Math.floor(index / perDistrict),
          n = index % perDistrict
        const t = 0.25
        city.select(area)
        city.update(n, 1, t, 0, true, true)
        const pose = levelView(area, n, width, height, t, true)
        pose.cx = pose.cy = 0.5
        // Frame the landmark, including the moving cable car, instead of the HUD.
        const lens = [
          [1.71, , 0.37],
          [2.46, -0.97, 0.1],
          [1.56, 0.075],
          [1.49],
          [1.98],
          [1.27, -0.38, 0.28],
          [3.39, -0.92],
          [2, -0.31, 0.26],
          [1.46, , 0.4],
          [1.21, , 0.51],
          [2.03, -0.53],
          [1.81, -0.48],
          [2.01, 0.04],
          [1.52, 0.054],
          [1.83, -0.56],
          [1.92, -0.32],
          [1.55, -0.99, -0.29],
          [1.35, -0.72, 0.27],
          [1.73, , 0.79],
          [1.25, , 0.39],
          [2.27],
          [2.42, 0.1],
          [1.89, -0.82],
          [1.63, -0.79, 0.1],
          [1.45, 0.81],
          [1.73, 0.33, 0.14],
          [1.72, -1.12, -0.11],
          [1.462, , 0.15],
          [1.66, , 0.07],
          [1.25, , 0.39],
        ]
        const [scale, angle, up = 0] = lens[index]
        if (index === 6) pose.target = [3.09, 2, -1.23]
        if (index === 15 || index === 13) pose.pitch = 0.59
        if (index === 16) pose.pitch = 0.44
        if (index === 1) pose.pitch = 0.54
        if (index === 14) pose.pitch = 0.455
        pose.scale *= scale
        pose.angle = angle ?? pose.angle
        pose.target[1] += up
        city.view(pose, width, height, 0, true)
        sky.update(t, true, false, area)
        renderer.clear()
        light.uPixelScale.value = (height / sky.height) * renderer.getPixelRatio()
        renderer.render(sky.scene, sky.camera)
        renderer.clearDepth()
        light.uPixelScale.value = city.scale * renderer.getPixelRatio()
        renderer.render(city.scene, city.camera)
        const print = document.createElement('canvas')
        print.width = width
        print.height = height
        const ctx = print.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(renderer.domElement, 0, 0, width, height)
        return print.toDataURL('image/webp', 0.81).split(',')[1]
      },
      { index, perDistrict, width, height }
    )
    await writeFile(resolve(destination, level.id + '.webp'), Buffer.from(art, 'base64'))
  }
  console.log(levels.length, 'album pictures rendered')
} finally {
  await browser?.close()
  await server.close()
}
