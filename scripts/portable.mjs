// Bundle the exact audited production files into a local file:// edition.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'dist')
const out = resolve(process.argv[2] ?? join(root, 'portable/Einmal-Licht-an-Koeln.html'))
const read = (path) => readFileSync(join(dist, path), 'utf8')
const embed = (path, mime) =>
  'data:' + mime + ';base64,' + readFileSync(join(dist, path)).toString('base64')

let html = read('index.html')
html = html.replace(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/, (_, path) => {
  const css = read(path).replace(
    /url\((['"]?)([^"')]+\.woff2)\1\)/g,
    (_, quote, font) => 'url("' + embed(join(dirname(path), font), 'font/woff2') + '")'
  )
  const localCss = css.replace(
    /url\((['"]?)([^"')]+\.jpg)\1\)/g,
    (_, quote, image) => 'url("' + embed(join(dirname(path), image), 'image/jpeg') + '")'
  )
  assert.equal(css.match(/data:font\/woff2/g)?.length, 3, 'Expected three game fonts')
  return '<style>' + localCss + '</style>'
})
html = html
  // file:// has no public URL for a link unfurler. Keep the artwork local.
  .replace(/\s*<meta (?:name="twitter:|property="og:)[^>]*>/g, '')
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/\s*<link rel="canonical"[^>]*>/, '')
  .replace('./favicon.ico', embed('favicon.ico', 'image/x-icon'))
  .replace('./favicon.svg', embed('favicon.svg', 'image/svg+xml'))
  .replace('./icon-192.png', embed('icon-192.png', 'image/png'))
  .replace('./apple-touch-icon.png', embed('apple-touch-icon.png', 'image/png'))
  .replace('./credits.txt', embed('credits.txt', 'text/plain;charset=utf-8'))
  .replace(/<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/, (_, path) => {
    let code = read(path).replace(/<\/script/gi, '<\\/script')
    // The web build loads pictures on demand. A local file must contain all 30.
    const prints = readdirSync(join(root, 'src/ui/prints')).filter((name) => name.endsWith('.webp'))
    let count = 0
    code = code.replace(
      /new URL\((["'`])([\w-]+\.webp)\1,\s*import\.meta\.url\)\.href/g,
      (_, quote, image) => {
        count++
        return quote + embed(join(dirname(path), image), 'image/webp') + quote
      }
    )
    assert.equal(count, prints.length, 'Expected an embedded photo for each album entry')
    let speech = 0
    code = code.replace(
      /new URL\((["'`])([\w-]+\.mp3)\1,\s*import\.meta\.url\)\.href/g,
      (_, quote, clip) => {
        speech++
        return quote + embed(join(dirname(path), clip), 'audio/mpeg') + quote
      }
    )
    assert.equal(speech, 2, 'Expected both dialogue tracks')
    return '<script type="module">' + code + '</script>'
  })
assert.ok(html.includes('<script type="module">'))
assert.doesNotMatch(html, /<(?:link|script)\s[^>]*\b(?:href|src)="(?!data:)/i)
assert.doesNotMatch(html, /url\(["']?\.{1,2}\//)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, html)
console.log('Portable build ·', Buffer.byteLength(html), 'bytes ·', out)
