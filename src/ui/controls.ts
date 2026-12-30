import { icon } from './icons.ts'
import { words, type Word } from './words.ts'
import type { Journey } from '../game/session.ts'

type Locale = 0 | 1
export type GuidePage = 'controls' | 'rules' | 'about'
const keys = (...caps: string[]) =>
  `<span class="caps" dir="ltr">${caps.map((c) => `<kbd>${c}</kbd>`).join('')}</span>`
const arrows = keys('←', '↑', '↓', '→')

function controlPage(lang: Locale, shortcuts: boolean, orbit: boolean) {
  const w = (id: Word) => words[id][lang]
  const row = (caps: string, text: Word) => `<div>${caps}<span>${w(text)}</span></div>`
  const either = (a: string, b: string) => `<span class="either">${a}<span>${w('or')}</span>${b}</span>`
  const arrowKeys = `<span role="img" aria-label="${w('arrowKeys')}">${arrows}</span>`
  const undo = `<span role="img" aria-label="${w('backspace')}">${keys('⌫')}</span>`
  if (orbit)
    return `<div class="book howto">
    <p>${icon('tap')}${w('glide')}</p>
    <div class="key-table">
      ${row(arrowKeys, 'orbitKey')}
      ${row(keys('−', '+'), 'zoom')}
      ${row(keys(w('spaceKey')), 'advance')}
      ${row(keys('Tab'), 'focusTab')}
      ${row(keys('Esc'), 'back')}
    </div>
  </div>`
  return `<div class="book howto">
    <div class="pointers">
      <p class="mouse-row">${icon('mouse')}${w('mouseChoice')}</p>
      <p class="tap-row">${icon('tap')}${w('tapChoice')}</p>
    </div>
    <div class="key-table">
      ${row(arrowKeys, 'pickKeys')}
      ${row(either(keys('Enter'), keys(w('spaceKey'))), 'confirmKeys')}
      ${row(shortcuts ? either(keys('Z'), undo) : undo, 'undoTip')}
      ${shortcuts ? row(keys('H'), 'hint') + row(keys('M'), 'soundKey') : ''}
      ${row(keys('Tab'), 'focusTab')}
      ${row(keys('Esc'), 'pause')}
    </div>
  </div>`
}

export function guide(j: Journey, lang: Locale, page: GuidePage, shortcuts: boolean, orbit: boolean) {
  const w = (id: Word) => words[id][lang]
  const choices: GuidePage[] = ['controls', 'rules', 'about']
  const content =
    page === 'controls'
      ? controlPage(lang, shortcuts, orbit)
      : page === 'about'
        ? `<div class="book about">
      <button class="control replay" data-action="intro">${icon('movie')}${w('introStart')}</button>
      <p class="story">${w('story')}</p>
      <p>${icon('plane')}${w('why')}</p>
      <p>${icon('heart')}${w('wishStory')}</p>
      <p>${icon('map')}${w('albumRule')}</p>
      <footer class="creator">
        <span>${w('createdBy')} <strong>mrbubbles-src</strong></span>
        <a href="https://www.mrbubbles-src.dev/" target="_blank" rel="noopener noreferrer">Website ${icon('external')}<span class="sr-only"> (${w('newTab')})</span></a>
        <a href="https://github.com/mrbubbles-src" target="_blank" rel="noopener noreferrer">GitHub ${icon('external')}<span class="sr-only"> (${w('newTab')})</span></a>
      </footer>
    </div>`
        : `<div class="book rules">
      <p>${icon('plane')}${w(j.pattern.post ? 'guideFlight' : 'book1')}</p>
      <p>${icon('undo')}${w('book2')}</p>
      <p>${icon(j.pattern.post ? 'mail' : 'heart')}${w(j.pattern.post ? 'heartRule' : 'singleWish')}</p>
      <p>${icon('moon')}${w(j.pattern.post ? 'guideNight' : 'book3')}</p>
      <p>${icon('bulb')}${w('ruleHints')}</p>
      <p>${icon('star')}${w(j.pattern.post ? 'goldPost' : 'goldTown')}</p>
    </div>`
  return `<div class="guide-pages" role="group" aria-label="${w('guide')}">
    ${choices.map((choice) => `<button aria-pressed="${page === choice}" data-action="guide-${choice}">${w(choice)}</button>`).join('')}
  </div>${content}`
}
