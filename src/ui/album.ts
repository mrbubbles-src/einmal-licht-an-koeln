import { levels, perDistrict } from '../game/levels.ts'
import { places, portraits } from '../game/places.ts'
import { icon } from './icons.ts'
import { dismiss, label, stamp } from './flight-book.ts'
import { lines, words, type Word } from './words.ts'

type Locale = 0 | 1
// Only the filenames are imported. An image is requested when its card is opened.
const photos = import.meta.glob<string>('./prints/*.webp', {
  query: '?url&no-inline',
  eager: true,
  import: 'default',
})
const photo = (n: number) => photos['./prints/' + levels[n].id + '.webp']
export const findText = (index: number, lang: Locale) => places[index].headline[lang]

function pageIndex(area: number, seen: number, lang: Locale) {
  const offset = area * perDistrict
  const count = Math.min(seen - offset, perDistrict)
  const complete = count === perDistrict
  const w = (id: Word) => words[id][lang]
  const rows = levels
    .slice(offset, offset + perDistrict)
    .map(({ name }, i) => {
      const n = offset + i
      return i < count
        ? `<button data-action="place-${n}">
      <img width="66" height="44" src="${photo(n)}" alt="">
      <span><small>${String(i + 1).padStart(2, '0')}</small>${name[lang]}</span>${icon('right')}
    </button>`
        : `<div class="blank">${icon('lock')}<span>${String(i + 1).padStart(2, '0')} · ${w('locked')}</span></div>`
    })
    .join('')
  return `<article class="pane keepsake contents area-${area}">
    ${dismiss(lang)}
    <header>
      <div class="stamp-seal">${stamp(area)}</div>
      <div><small>${w('album')} · ${count} / ${perDistrict}</small>
      <h2 tabindex="-1" id="panel-heading">${label(area, lang)}</h2></div>
    </header>
    <p>${complete ? portraits[area][lang] : w('albumRule')}</p>
    <div class="gallery">${rows}</div>
    <button class="control" data-action="close">${icon('check')}${w('close')}</button>
  </article>`
}

export function albumPage(area: number, n: number, seen: number, lang: Locale) {
  if (n < 0) return pageIndex(area, seen, lang)
  const w = (id: Word) => words[id][lang]
  const a = places[n]
  const first = area * perDistrict,
    end = Math.min(first + perDistrict, seen)
  const turn = (previous: boolean) => {
    const destination = previous ? n - 1 : n + 1
    const off = destination < first || destination >= end
    return `<button class="round ${previous ? 'page-before' : 'page-after'}" data-action="place-${destination}" aria-label="${w(previous ? 'prevStop' : 'nextStop')}" ${off ? 'disabled' : ''}>${icon(previous ? 'left' : 'right')}</button>`
  }
  return `<article class="pane keepsake field-note area-${area}">
    ${dismiss(lang)}
    <header><small>${w('album')} · ${label(area, lang)} · ${n - first + 1} / ${perDistrict}</small>
    <h2 tabindex="-1" id="panel-heading">${levels[n].name[lang]}</h2></header>
    <figure>
      <img src="${photo(n)}" width="540" height="324" alt="">
      <figcaption>${lines[n][lang]}</figcaption>
    </figure>
    <div class="fact">
      <h3>${findText(n, lang)}</h3>
      <p>${a.text[lang]}</p>
      <a href="${a.url}" target="_blank" rel="noopener noreferrer" hreflang="de">${w('source')} · ${a.source} ${icon('external')}<span class="sr-only"> (${w('newTab')})</span></a>
    </div>
    <nav aria-label="${w('album')}">
      ${turn(true)}
      <button class="control" data-action="album-${area}">${icon('map')}${w('allStops')}</button>
      ${turn(false)}
    </nav>
  </article>`
}
