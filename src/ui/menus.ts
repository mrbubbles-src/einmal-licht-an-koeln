import type { Journey } from '../game/session.ts'
import { perDistrict } from '../game/levels.ts'
import { label } from './flight-book.ts'
import type { Display } from './hud.ts'
import { icon, type Icon } from './icons.ts'
import { guide } from './controls.ts'
import { words, type Word } from './words.ts'

type Locale = 0 | 1
export function menuButton(
  lang: Locale,
  action: string,
  label: Word,
  art: Icon | null = null,
  cls = 'round',
  tipText?: string
) {
  const name = words[label][lang]
  const hide = cls.includes('round')
  const tip =
    tipText ??
    (action === 'settings'
      ? name + ' · Deutsch / English'
      : action === 'undo'
        ? words.undoTip[lang]
        : hide && !cls.includes(' x')
          ? name
          : '')
  const shortcut = action === 'pause' || action === 'closeView' ? 'Escape' : action === 'help' ? '?' : ''
  const opens = [
    'pause',
    'settings',
    'mixer',
    'help',
    'log',
    'new',
    'preferences',
    'controls',
    'backup',
    'intro',
  ].includes(action)
  return `<button class="${cls}" data-action="${action}" ${hide ? 'aria-label="' + name + '"' : ''}${tip ? ' data-tip="' + tip + '"' : ''}${shortcut ? ' aria-keyshortcuts="' + shortcut + '"' : ''}${opens ? ' aria-haspopup="dialog"' : ''}>${art ? icon(art) : ''}${hide ? '' : name}</button>`
}

function sliders(s: Display, lang: Locale) {
  const slider = (channel: 'music' | 'effects') => {
    const n = s[channel],
      label = words[channel][lang]
    return `<label class="volume"><span>${label}</span>
      <input type="range" min="0" max="100" step="1" name="${channel}" value="${n}" aria-label="${label}">
      <output aria-hidden="true">${n}%</output></label>`
  }
  return `<div class="mixer">${slider('music')}${slider('effects')}
    <div class="sound-check">
      <button class="plain test-audio" data-action="audioTest" aria-describedby="test-result">${icon('music')}${words.audioTest[lang]}</button>
      <p class="test-result" id="test-result" role="status">${words.audioSample[lang]}</p>
    </div>
  </div>`
}

export function menuPage(j: Journey, s: Display, lang: Locale, classicTotal: number) {
  const { panel, saved, guide: page } = s
  const w = (id: Word) => words[id][lang]
  const button = menuButton.bind(null, lang)
  const close = button('close', 'close', 'close', 'round x')
  const ok = button('close', 'ok', 'check', 'play')
  const done = `<div class="pane-actions">${ok}</div>`
  const mute = button(
    'sound',
    s.sound ? 'soundKeyOff' : 'soundKeyOn',
    s.sound ? 'mute' : 'volume',
    'control',
    w(s.sound ? 'soundOff' : 'soundOn')
  )
  const mode = w(j.save.master ? 'master' : 'classic')
  const pane = (heading: Word, content: string) => `<div class="pane">${close}
  <h2 tabindex="-1" id="panel-heading">${w(heading)}</h2>${content}</div>`
  if (panel === 'mixer')
    return pane('volume', sliders(s, lang) + `<div class="pane-actions">${mute}${ok}</div>`)
  if (panel === 'settings') {
    const shortcuts = [
      ['H', 'hint'],
      ['Z', 'undoTip'],
      ['M', 'soundKey'],
    ] as const
    const keys = shortcuts.map(([key, title]) => `<span><kbd>${key}</kbd> ${w(title)}</span>`).join('')
    const toggle = (action: 'motion' | 'shortcuts', id: Word, active: boolean) =>
      `<button type="button" class="preference" role="switch" aria-checked="${active}" data-action="${action}" ${action === 'shortcuts' ? 'aria-describedby="key-list"' : ''}>
        <i>${active ? icon('check') : ''}</i>${w(id)}<small aria-hidden="true">${w(active ? 'on' : 'off')}</small>
      </button>`
    return pane(
      'settings',
      `<div class="preference-fields">
        <div class="switch-language" role="group" aria-label="${w('language')} · ${w('voices')}">
        <b>${w('language')}</b>
        <div class="guide-pages">
          <button data-action="lang-auto" aria-pressed="${s.languageChoice === 'auto'}" data-tip="${w('useBrowser')}" aria-label="${w('automatic')} · ${w('useBrowser')}">${w('automatic')}</button>
          <button data-action="lang-de" lang="de" data-tip="${words.voices[0]}" aria-pressed="${s.languageChoice === 'de'}">Deutsch</button>
          <button data-action="lang-en" lang="en" data-tip="${words.voices[1]}" aria-pressed="${s.languageChoice === 'en'}">English</button>
        </div></div>
        ${toggle('motion', 'reduce', s.reduce)}
        <div class="keyboard-settings">
          ${toggle('shortcuts', 'shortcut', s.shortcuts)}
          <div class="key-list" id="key-list">${s.shortcuts ? keys : `<span>${w('shortcutInfo')}</span>`}</div>
        </div>
      </div>
      <div class="settings-links">
      <button class="settings-link open-controls" data-action="controls" aria-haspopup="dialog">
        ${icon('keyboard')}<span>${w('controls')}<small>${w('controlsInfo')}</small></span>${icon('right')}
      </button>
      <button class="settings-link save-files" data-action="backup" aria-haspopup="dialog">
        ${icon('download')}<span>${w('backup')}<small>${w('files')}</small></span>${icon('right')}
      </button></div>
      ${sliders(s, lang)}
      <div class="pane-actions">${mute}${ok}</div>`
    )
  }
  if (panel === 'guide')
    return pane('guide', guide(j, lang, page, s.shortcuts, s.screen === 'postcard') + done)
  if (panel === 'unlock') {
    const district = label(s.locked, lang)
    return pane(
      'master',
      `<div class="unlock-circle">${icon('lock')}${district} · ${classicTotal} / ${perDistrict}</div>
    <p>${s.locked ? w('classicFirst').replace('¥', district) : w('unlockRule')}</p>
    <p class="fine">${w('unlockLater')}</p>
    <div class="pane-actions">${s.locked ? button('toClassic', 'returnClassic', 'play', 'play') : ok}</div>`
    )
  }
  if (panel === 'confirm')
    return pane(
      'new',
      `<div class="stop">${mode}</div><p>${w('confirm')}</p><p class="fine">${icon('check')}${w('restartKeep')}</p>
    <div class="pane-actions">${button('close', 'cancel', null, 'control')}${button('restart', 'restartTitle', 'play', 'play')}</div>`
    )
  return pane(
    'pause',
    `
    <div class="pause-status">${mode} · ${j.level.name[lang]}</div>
    <div class="pane-actions">
      ${button('close', 'resume', 'play', 'play')}
      ${button('home', 'title', 'home', 'control')}
    </div>
    <p class="fine">${saved ? icon('check') : ''}${w(saved ? 'savedHint' : 'unsaved')}</p>
    <div class="pause-links">
      ${button('log', 'log', 'book', 'control')}
      ${button('help', 'help', 'help', 'control')}
      ${button('preferences', 'settings', 'settings', 'control')}
      ${button('new', 'new', 'reset', 'plain')}
    </div>`
  )
}
