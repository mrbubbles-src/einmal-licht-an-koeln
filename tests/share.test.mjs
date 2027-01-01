// Link readers use the static document and do not start the game.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const head = readFileSync(new URL('../index.html', import.meta.url), 'utf8').split('</head>')[0]
const asset = (file) => readFileSync(new URL('../public/' + file, import.meta.url))
const tags = [...head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)]
const values = (key) => tags.filter(([, name]) => name === key).map(([, , text]) => text)

test('the web app launches at the game root with both install icon sizes', () => {
  assert.match(head, /<link rel="manifest" href="\.\/game\.webmanifest"/)
  const app = JSON.parse(asset('game.webmanifest'))
  assert.equal(app.start_url, './')
  assert.equal(app.scope, './')
  assert.equal(app.display, 'standalone')
  for (const size of [192, 512]) {
    const icon = app.icons.find((it) => it.sizes === size + 'x' + size)
    const png = asset(icon.src)
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
  }
})

test('shared links use still images and the trailer stays separately streamable', () => {
  assert.doesNotMatch(head, /og:video|twitter:player|trailer\.mp4/i)
  const bytes = asset('trailer.mp4')
  assert.equal(bytes.toString('ascii', 4, 8), 'ftyp')
  assert.ok(bytes.indexOf('moov') > 0 && bytes.indexOf('moov') < bytes.indexOf('mdat'))
})

test('shared links advertise exactly one wide image', () => {
  const title = head.match(/<title>(.+)<\/title>/)[1]
  const canonical = new URL(head.match(/rel="canonical" href="([^"]+)"/)[1])
  assert.equal(canonical.protocol, 'https:')
  assert.deepEqual(values('og:url'), [canonical.href])
  for (const prefix of ['og', 'twitter']) {
    assert.deepEqual(values(prefix + ':title'), [title])
    assert.deepEqual(values(prefix + ':description'), values('description'))
  }
  assert.deepEqual(values('twitter:card'), ['summary_large_image'])
  const image = new URL('koeln-am-abend.jpg', canonical)
  assert.deepEqual(values('og:image'), [image.href])
  assert.deepEqual(values('og:image:width'), ['1200'])
  assert.deepEqual(values('og:image:height'), ['630'])
  assert.deepEqual(values('og:image:type'), ['image/jpeg'])
  assert.equal(values('og:image:alt').length, 1)
  assert.match(values('og:image:alt')[0], /Papierflieger/)
  assert.doesNotMatch(head, /twitter:image|og:image:(?:url|secure_url)|koeln-quadrat/i)
  const bytes = asset(image.pathname.slice(1))
  assert.equal(bytes.readUInt16BE(0), 0xffd8)
  assert.ok(bytes.length < 1_000_000)
})

test('icon links include a vector, three native tab sizes and two touch icons', () => {
  const icons = [...head.matchAll(/<link rel="(?:apple-touch-)?icon"[^>]+href="\.\/([^"]+)"/g)].map(
    ([, file]) => file
  )
  assert.deepEqual(
    new Set(icons),
    new Set(['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png'])
  )
  assert.match(asset('favicon.svg').toString(), /<svg [^>]+viewBox=/)
  const png = (bytes, size) => {
    assert.equal(bytes.toString('ascii', 1, 4), 'PNG')
    assert.equal(bytes.readUInt32BE(16), size)
    assert.equal(bytes.readUInt32BE(20), size)
  }
  png(asset('apple-touch-icon.png'), 180)
  png(asset('icon-192.png'), 192)
  const ico = asset('favicon.ico')
  assert.equal(ico.readUInt16LE(4), 3)
  for (const [i, size] of [16, 32, 48].entries()) {
    const pos = 6 + 16 * i
    assert.deepEqual([...ico.subarray(pos, pos + 2)], [size, size])
    const offset = ico.readUInt32LE(pos + 12)
    png(ico.subarray(offset, offset + ico.readUInt32LE(pos + 8)), size)
  }
})

test('browser instructions and reload work without the game module', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const help = html.match(/<section id="script-help"[^>]*>([\s\S]*?)<\/section>/)[1]
  assert.doesNotMatch(help, /onclick|<script/)
  assert.match(help, /<a href="">Neu laden · Reload<\/a>/)
  const sections = help.split('<details name="scripts"')
  assert.equal(sections.length, 3)
  for (const language of sections.slice(1)) {
    for (const browser of ['Brave', 'Safari', 'Chrome', 'Edge', 'Firefox', 'Samsung Internet'])
      assert.ok(language.includes(browser))
    assert.equal(language.match(/<summary>/g).length, 5)
    assert.equal(language.match(/<\/details>/g).length, 5)
  }
})
