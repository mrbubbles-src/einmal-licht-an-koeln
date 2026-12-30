import {
  allowance,
  expertAccess,
  movesTaken,
  points,
  maximum,
  type Journey,
  type Save,
} from '../game/session.ts'
import { districts, levels, perDistrict } from '../game/levels.ts'
import { minimum, inOrder } from '../game/stitch.ts'
import { icon } from './icons.ts'
import { words, lines, type Word } from './words.ts'
import { wishes } from './wishes.ts'

type Locale = 0 | 1
const grades: Word[] = ['easy', 'medium', 'hard']
const expertGrades: Word[] = ['hard', 'tougher', 'trickiest']
const chapters: Word[] = ['chapterOne', 'chapterTwo', 'chapterThree']
const landmarks = [
  '<path d="M7 39V21h2L14 3l5 18h2v18M27 39V21h2l5-18 5 18h2v18M21 27l3-4 3 4M4 39h40M12 30v5m4-5v5m16-5v5m4-5v5"/><circle cx="24" cy="31" r="2"/>',
  '<path d="M8 39h32M15 39l3-19h12l3 19M15 19h18l-3-3H18zm3-3V9l6-5 6 5v7m-6-4v1M6 8l7 3M5 17l8-2m29-7-7 3m8 6-8-2M18 26h12m-13 6h14"/>',
  '<path d="M5 34V7h18v9H14v18m6-18v17m5 1V11h18v9h-9v14m6-14v13M3 39q4-3 8 0t8 0 8 0 8 0 8 0M9 11h10m10 4h10"/>',
]
export function stamp(i: number) {
  return `<svg class="stamp" viewBox="0 0 48 44" fill="none" stroke="currentColor"
    stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${landmarks[i]}</svg>`
}

export const dismiss = (lang: Locale) =>
  `<button data-action="close" class="round x" aria-label="${words.close[lang]}">${icon('close')}</button>`
export const label = (i: number, lang: Locale) => (i === 0 && lang ? 'Old Town' : districts[i])

export function welcome(j: Journey, lang: Locale) {
  const area = j.district,
    w = (id: Word) => words[id][lang]
  if (area === 0)
    return `<div class="pane welcome">
    ${dismiss(lang)}
    <div class="seal tone-0">${stamp(0)}</div>
    <h2 id="panel-heading">${w('masterStart')}</h2>
    <div class="book">
    <p>${icon('plane')}${w('masterStory')}</p>
    <p>${icon('starMedal')}${w('masterFirst')}</p>
    <p>${icon('bulb')}${w('ruleHints')}</p>
    <p>${icon('book')}${w('masterBooks')}</p>
    </div>
    <button class="play" data-action="close">${icon('play')}${w('go')}</button>
  </div>`
  return `<div class="pane welcome">
    ${dismiss(lang)}
    <div class="seal tone-${area}">${stamp(area)}</div>
    <div class="stop">${w(area === 2 ? 'introHarbour' : 'intro')}</div>
    <h2 id="panel-heading">${label(area, lang)}</h2>
    <div class="book">
    <p>${icon('heart')}${w(chapters[area])}</p>
    <p>${icon('mail')}${w('heartRule')}</p>
    <p>${icon('star')}${w('goldRule')}</p>
    <p>${icon('bulb')}${w('ruleHints')}</p>
    </div>
    <button class="play" data-action="close">${icon('play')}${w('go')}</button>
  </div>`
}

function lockedExpert(j: Journey, area: number, lang: Locale, classic: Save) {
  const w = (id: Word) => words[id][lang]
  const { local, previous, visited } = expertAccess(classic, j.save, area)
  const goal = (mode: Word, district: number, count: number) => `<li>
    ${icon(count === perDistrict ? 'check' : 'lock')} <span>${w(mode)} · ${label(district, lang)}</span>
    <strong>${count} / ${perDistrict}</strong></li>`
  const next = j.save.solved
  const canContinue = expertAccess(classic, j.save, Math.floor(next / perDistrict)).allowed
  return `<div class="blocked expert-goals">
    <strong>${w('goals')}</strong>
    <ul>
    ${visited ? '' : goal('classic', area, local)}
    ${area > 0 ? goal('master', area - 1, previous) : ''}
    </ul>
    <button class="play" data-action="${canContinue ? 'choose-' + next : 'toClassic'}">${icon('play')}${w(canContinue ? 'continueMaster' : 'returnClassic')}</button>
  </div>`
}

export function logbook(j: Journey, area: number, lang: Locale, found: number, classic: Save) {
  const w = (id: Word) => words[id][lang]
  const { solved, index, records, spent } = j.save
  const levels = j.levels
  const offset = area * perDistrict
  const lockedMaster = !!j.save.master && !expertAccess(classic, j.save, area).allowed
  const total = Math.max(0, Math.min(perDistrict, solved - offset))
  const tabs = districts
    .map((_, i) => {
      const start = i * perDistrict
      const locked = solved < start || (!!j.save.master && !expertAccess(classic, j.save, i).allowed)
      const mastered =
        solved >= start + perDistrict &&
        levels
          .slice(start, start + perDistrict)
          .every(
            (_, n) =>
              records[start + n]?.[0] &&
              points(levels[start + n].pattern, records[start + n][0]) === maximum
          )
      return `<button class="zone tone-${i}" data-action="zone-${i}" aria-pressed="${area === i}">
      ${mastered ? `<span class="mastered" data-tip="${w('mastered')}">${icon('star')}<span class="sr-only">${w('mastered')}</span></span>` : ''}
      ${stamp(i)}
      <span>${label(i, lang)}</span>
      <small>${locked ? icon('lock') : ''}${w((j.save.master ? expertGrades : grades)[i])}</small></button>`
    })
    .join('')
  const result = levels.slice(offset, offset + perDistrict)
  let stars = 0,
    best = 0
  const rows = result
    .map(({ name, pattern }, n) => {
      const id = offset + n
      const here = id === index,
        locked = id > solved,
        won = id < solved
      const flight = records[id]?.[0]
      const goal = minimum(pattern)
      const value = flight ? points(pattern, flight) : 0
      const perfect = value === maximum
      best += value
      if (perfect) stars++
      const state = locked ? 'lock' : !won ? 'play' : perfect ? 'star' : 'check'
      const status = locked ? w('locked') : !won ? w('firstFlight') : perfect ? w('reached') : w('tally')
      const details: string[] = [status]
      if (!locked) details.push(w('min') + ' ' + goal)
      return `<button class="row${here ? ' current' : ''}${perfect ? ' shortest' : ''}" data-action="${won ? 'rank' : 'choose'}-${id}" ${locked ? 'disabled' : ''} ${here ? 'aria-current="true"' : ''}
      >
      <span class="number">${n + 1}</span><span class="level-name">${name[lang]}</span>
      <b>${value || '–'}<span class="sr-only"> ${w('points')}</span></b><span>${flight ? movesTaken(flight) : '–'}<span class="sr-only"> ${w('moves')}</span></span>
      ${icon(state)}<span class="sr-only">${details.join(', ')}</span></button>`
    })
    .join('')
  const section = lockedMaster
    ? lockedExpert(j, area, lang, classic)
    : solved < offset
      ? `<div class="blocked">
      ${icon('lock')}<p>${w('unlock').replace('¥', lang && area === 1 ? 'the Old Town' : label(area - 1, lang))}</p>
      <button class="play" data-action="choose-${solved}">${icon('play')}${w('resume')}</button>
    </div>`
      : `<div class="ledger">
      <div class="legend"><span>${total} / ${perDistrict} ${w('tally')} <b class="star-key">${icon('star')}<span class="sr-only">${w('reached')}</span> = ${maximum}<span class="sr-only"> ${w('points')}</span></b></span>
        <span>${w('points')}</span><span>${w('moves')}</span></div>
      <div class="entries">${rows}</div>
      <div class="totals">
        <span data-tip="${w('hintCount')}"><span class="sr-only">${w('hintCount')}</span>${icon('bulb')}${allowance - spent[area]} / ${allowance}</span>
        <span data-tip="${w('points')}"><span class="sr-only">${w('points')}</span>${icon('trophy')}${best} / ${maximum * perDistrict}</span>
        <span data-tip="${w('logKey')}"><span class="sr-only">${w('reached')}</span>${icon('star')}${stars} / ${perDistrict}</span>
      </div>
    </div>`
  return `<div class="pane log">
    ${dismiss(lang)}
    <h2 id="panel-heading">${w(j.save.master ? 'masterLog' : 'bookTitle')}</h2>
    <nav class="districts" aria-label="${w('district')}">${tabs}</nav>
    ${section}
    ${
      found > offset
        ? `<div class="log-trips">
      <button class="control view-album" data-action="album-${area}">${icon('map')}${w('album')}</button>
      ${total === perDistrict ? `<button class="control view-district" data-action="view-${area}">${icon('plane')}${w('postcard')}</button>` : ''}
    </div>`
        : ''
    }
  </div>`
}

export function ranking(j: Journey, entry: number, lang: Locale) {
  const w = (id: Word) => words[id][lang],
    s = j.save
  const { name, pattern } = j.levels[entry]
  const selected = s.index === entry
  const flight = selected && !j.complete ? s : s.drafts[entry]
  const saved = s.records[entry] ?? []
  const district = Math.floor(entry / perDistrict)
  const goal = minimum(pattern)
  const rows = saved
    .map(
      (run, i) =>
        `<tr><th scope="row"><i>${i + 1}</i></th><td>${points(pattern, run)}${points(pattern, run) === maximum ? icon('star') : ''}</td><td>${movesTaken(run)}</td><td>${run.undone}</td><td>${run.hints}</td>${pattern.post ? `<td aria-label="${w(inOrder(pattern, run.route) ? 'ordered' : 'otherOrder')}">${inOrder(pattern, run.route) ? icon('check') : '–'}</td>` : ''}</tr>`
    )
    .join('')
  return `<div class="pane ranking">
    ${dismiss(lang)}
    <div class="stop">${label(district, lang)} · ${(entry % perDistrict) + 1} / ${perDistrict}</div>
    <h2 id="panel-heading">${name[lang]}</h2>
    <div class="goal">${icon('star')}${goal} ${w('moves')} · ${maximum} ${w('points')}
    <button class="plain read-link" data-action="place-${entry}">${icon('map')}${w('album')}</button>
    ${saved.length || (!pattern.post && s.solved > entry) ? `<button data-action="letter-${entry}" class="plain read-link" aria-haspopup="dialog">${icon(pattern.post ? 'mail' : 'heart')}${w(pattern.post ? 'oneLetter' : 'readWish')}</button>` : ''}
    </div>
    ${
      rows
        ? `<table>
      <caption>${w('podium')}</caption>
      <thead><tr><th>#</th><th>${w('points')}</th><th>${w('moves')}</th><th>${w('trace')}</th><th>${w('tips')}</th>${pattern.post ? `<th data-tip="${w('ordered')}">${icon('heart')}<span class="sr-only">${w('ordered')}</span></th>` : ''}</tr></thead>
      <tbody>${rows}</tbody>
    </table>`
        : `<p>${w(s.solved > entry ? 'playedBefore' : 'none')}</p>`
    }
    <p class="about-score">${w(pattern.post ? 'basePost' : 'baseTown')} ${w('scoreInfo')}</p>
    <div class="pane-actions">
      <button class="control" data-action="ranksBack">${icon('book')}${w('log')}</button>
      <button class="play" data-action="${flight ? 'choose' : 'retry'}-${entry}">${icon('play')}${w(flight ? 'resume' : 'tryNow')}</button>
    </div>
  </div>`
}

export function openedLetter(index: number, lang: Locale, solved: number) {
  const area = Math.floor(index / perDistrict)
  const w = (id: Word) => words[id][lang]
  const { name } = levels[index]
  const letter = wishes(index, lang)
  if (area === 0) {
    const { sender, text } = letter[0]
    const count = Math.min(solved, perDistrict)
    const hearts = Array.from(
      { length: perDistrict },
      (_, n) => `<span class="${n === index ? 'here' : n < count ? 'found' : ''}">${icon('heart')}</span>`
    ).join('')
    return `<article class="pane letter town-wish">
      ${dismiss(lang)}
      <div class="postmark">${stamp(area)}<span>${label(area, lang)}</span></div>
      <header><span>${w('wishMail')}</span><h2 id="panel-heading">${lang ? name[lang] : name[lang].replace('Hohenzollernbrücke', 'Hohenzollern&shy;brücke')}</h2></header>
      <p>${w('wishFrom').replace('¥', sender)}</p>
      <ol><li><span class="ink-heart">${icon('heart')}</span><span>${lang ? '“' : '„'}${text}${lang ? '”' : '“'}</span></li></ol>
      <footer>${lines[index][lang]}
        <div class="kept-wishes"><span aria-hidden="true">${hearts}</span><b>${count} / ${perDistrict} ${w('wishesFound')}</b></div>
      </footer>
      <button class="control" data-action="close">${icon('check')}${w('close')}</button>
    </article>`
  }
  const rows = letter
    .map(
      ({ sender, text }, n) =>
        `<li><span class="ink-heart">${icon('heart')}<b>${n + 1}</b></span>
       <span>${text} <i>${sender}</i></span></li>`
    )
    .join('')
  return `<article class="pane letter">
    ${dismiss(lang)}
    <div class="postmark">${stamp(area)}<span>${label(area, lang)}</span></div>
    <header><span>${w('letterTitle')}</span><h2 id="panel-heading">${name[lang]}</h2></header>
    <p>${w('letterReader')}</p>
    <ol>${rows}</ol>
    <footer>${w('letterNote')} ${lines[index][lang]}</footer>
    <button class="control" data-action="close">${icon('check')}${w('close')}</button>
  </article>`
}
