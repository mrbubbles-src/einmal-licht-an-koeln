// Author the title cards with the game's own wool, typography and 3D models.
// The production site serves the resulting files even with JavaScript off.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const destination = resolve(process.argv[2] ?? 'public')
const svg = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8')

// ICO directory entries point at the native-size PNGs in the same file.
function iconFile(images) {
  const header = Buffer.alloc(6 + images.length * 16)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  let offset = header.length
  for (const [i, { size, bytes }] of images.entries()) {
    const pos = 6 + 16 * i
    header[pos] = header[pos + 1] = size
    header.writeUInt16LE(1, pos + 4)
    header.writeUInt16LE(32, pos + 6)
    header.writeUInt32LE(bytes.length, pos + 8)
    header.writeUInt32LE(offset, pos + 12)
    offset += bytes.length
  }
  return Buffer.concat([header, ...images.map((f) => f.bytes)])
}

async function drawIcons(page) {
  const images = []
  for (const size of [16, 32, 48, 180, 192, 512]) {
    const data = await page.evaluate(
      async ({ source, size }) => {
        const art = new Image()
        const svg = size >= 180 ? source.replace('rx="15"', 'rx="0"') : source
        art.src =
          'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(svg.replace('<svg ', `<svg width="${size}" height="${size}" `))
        await art.decode()
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        const ctx = canvas.getContext('2d')
        ctx.drawImage(art, 0, 0, size, size)
        return canvas.toDataURL('image/png').split(',')[1]
      },
      { source: svg, size }
    )
    const bytes = Buffer.from(data, 'base64')
    if (size <= 48) images.push({ size, bytes })
    if (size >= 180)
      await writeFile(resolve(destination, size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`), bytes)
  }
  await writeFile(resolve(destination, 'favicon.ico'), iconFile(images))
}

async function card(browser, width, height, name) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
  page.on('pageerror', console.error)
  await page.route('**/__title.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><canvas id="world"></canvas><h1 lang="de"><span>Einmal</span><strong>Licht an,</strong><em>Köln</em></h1>',
    })
  )
  await page.goto(server.resolvedUrls.local[0] + '__title.html')
  await page.evaluate(async () => {
    await import('/src/ui/style.css')
    const { Stage } = await import('/src/art/stage.ts')
    const { coverView } = await import('/src/art/city.ts')
    const { Journey } = await import('/src/game/session.ts')
    const w = innerWidth,
      h = innerHeight,
      square = w === h
    const title = document.querySelector('h1')
    title.style.cssText =
      'position:absolute; top:' +
      (square ? '21%' : '54%') +
      '; left:' +
      (square ? '49%' : '22%') +
      '; font-size:' +
      (square ? '94px' : '86px') +
      ';transform:translate(-50%,-50%) rotate(-5deg);text-align:center;'
    await document.fonts.ready
    if (!['Caprasimo', 'Pacifico'].every((f) => document.fonts.check('64px ' + f)))
      throw Error('Missing title font')
    const stage = new Stage(document.querySelector('canvas'))
    const { city, sky, renderer, light, front, lens, plane, tail } = stage
    stage.time = 1.138
    stage.draw(0, -1, 1, false, true, true, new Journey(), {})
    const view = coverView(w, h, stage.time)
    view.cx = square ? 0.5 : 0.681
    view.cy = square ? 0.688 : 0.524
    view.scale = square ? 56.5 : 52.25
    view.pitch = 0.46
    city.view(view, w, h, 0, true)
    const target = square ? [0.144 * w, 0.643 * h] : [0.358 * w, 0.822 * h]
    const dx = target[0] - plane.position.x,
      dy = target[1] - plane.position.y
    plane.position.x += dx
    plane.position.y += dy
    tail.mesh.position.set(dx, dy, 0)
    renderer.clear()
    light.uPixelScale.value = (h / sky.height) * renderer.getPixelRatio()
    renderer.render(sky.scene, sky.camera)
    renderer.clearDepth()
    light.uPixelScale.value = city.scale * renderer.getPixelRatio()
    renderer.render(city.scene, city.camera)
    renderer.clearDepth()
    light.uPixelScale.value = renderer.getPixelRatio()
    renderer.render(front, lens)
  })
  const image = await page.screenshot({
    path: resolve(destination, name),
    type: 'jpeg',
    quality: 92,
    scale: 'css',
  })
  console.log(name, width, height, image.length)
  return page
}

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false, hmr: false, watch: null },
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true, include: ['three'] },
})
let browser
try {
  await mkdir(destination, { recursive: true })
  await server.listen()
  browser = await chromium.launch({ args: ['--enable-gpu', '--enable-unsafe-swiftshader'] })
  const page = await card(browser, 1200, 630, 'koeln-am-abend.jpg')
  await drawIcons(page)
  await card(browser, 960, 960, 'koeln-quadrat.jpg')
} finally {
  await browser?.close()
  await server.close()
}
