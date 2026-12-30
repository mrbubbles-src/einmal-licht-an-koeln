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

test('the first social image is the wide card and all cards belong to the game', () => {
  const title = head.match(/<title>(.+)<\/title>/)[1]
  const canonical = new URL(head.match(/rel="canonical" href="([^"]+)"/)[1])
  assert.equal(canonical.protocol, 'https:')
  assert.deepEqual(values('og:url'), [canonical.href])
  for (const prefix of ['og', 'twitter']) {
    assert.deepEqual(values(prefix + ':title'), [title])
    assert.deepEqual(values(prefix + ':description'), values('description'))
  }
  assert.deepEqual(values('twitter:card'), ['summary_large_image'])
  const cards = values('og:image')
  assert.deepEqual(values('twitter:image'), [cards[0]])
  assert.deepEqual(values('twitter:image:alt'), [values('og:image:alt')[0]])
  assert.deepEqual(values('og:image:width'), ['1200', '960'])
  assert.deepEqual(values('og:image:height'), ['630', '960'])
  assert.equal(new Set(cards).size, 2)
  for (const [i, url] of cards.entries()) {
    const image = new URL(url)
    assert.equal(image.origin, canonical.origin)
    assert.equal(values('og:image:type')[i], 'image/jpeg')
    assert.ok(values('og:image:alt')[i].includes('Papierflieger'))
    const bytes = asset(image.pathname.slice(1))
    assert.equal(bytes.readUInt16BE(0), 0xffd8)
    assert.ok(bytes.length < 1_000_000)
  }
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
