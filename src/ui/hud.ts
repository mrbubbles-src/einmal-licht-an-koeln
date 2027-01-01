import { collected, closed, inOrder, ready } from '../game/stitch.ts'
import { logbook, ranking, welcome, openedLetter, label } from './flight-book.ts'
import { wishes } from './wishes.ts'
import { backup } from './backup.ts'
import type { Story } from '../game/story.ts'
import { storyPage, paintStory } from './story.ts'
import { menuButton, menuPage } from './menus.ts'
import { tooltips } from './tooltips.ts'
import type { GuidePage } from './controls.ts'
import { albumPage, findText } from './album.ts'
import {
  discoveries,
  expertAvailable,
  expertAccess,
  movesTaken,
  points,
  type Journey,
  type Save,
} from '../game/session.ts'
import { districts, nightfall, perDistrict } from '../game/levels.ts'
import { icon, type Icon } from './icons.ts'
import { instructions, lines, words, type Language, type LanguageChoice, type Word } from './words.ts'
import type { Layout } from './layout.ts'

export type Screen = 'cover' | 'play' | 'reward' | 'postcard'
export type Panel =
  | 'intro'
  | 'guide'
  | 'pause'
  | 'confirm'
  | 'mixer'
  | 'log'
  | 'rank'
  | 'welcome'
  | 'letter'
  | 'backup'
  | 'settings'
  | 'unlock'
  | 'album'
  | null
export interface Display {
  screen: Screen
  language: Language
  languageChoice: LanguageChoice
  story?: Story
  panel: Panel
  guide: GuidePage
  shortcuts: boolean
  districtPage: number
  place: number
  locked: number
  sound: boolean
  music: number
  effects: number
  reduce: boolean
  saved: boolean
  resume: boolean
  area: number
  entry: number
}

export class Hud {
  readonly root = document.getElementById('game')!
  readonly popup = document.createElement('dialog')
  private copy = document.createElement('div')
  private live = document.createElement('p')
  private storyBounds?: DOMRectReadOnly
  private state: Display
  private oldFocus = ''
  private lastPanel: Panel = null
  private dismissTip = tooltips(this.root)
  private focusTrail = new Map<Panel, { action: string; scroll: number }>()
  private restore: (file: Save) => void
  private savedBook: (master: boolean) => Save
  constructor(state: Display, restore: (file: Save) => void, savedBook: (master: boolean) => Save) {
    this.savedBook = savedBook
    this.state = state
    this.restore = restore
    this.root.append(this.copy, this.live, this.popup)
    this.live.className = 'sr-only'
    this.live.setAttribute('role', 'status')
    this.live.setAttribute('aria-live', 'polite')
    this.popup.setAttribute('aria-labelledby', 'panel-heading')
  }
  get lang() {
    return this.state.language === 'de' ? 0 : 1
  }
  text(id: Word) {
    return words[id][this.lang]
  }
  private button(action: string, label: Word, art: Icon | null = null, cls = 'round') {
    return menuButton(this.lang, action, label, art, cls)
  }
  private get found() {
    return Math.max(discoveries(this.savedBook(false)), discoveries(this.savedBook(true)))
  }
  private volumeInfo() {
    const s = this.state
    return (
      this.text('volume') +
      ' · ' +
      (s.sound
        ? this.text('music') + ' ' + s.music + ' % · ' + this.text('effects') + ' ' + s.effects + ' %'
        : this.text('muted'))
    )
  }
  private speaker() {
    return menuButton(
      this.lang,
      'mixer',
      'volume',
      this.state.sound ? 'volume' : 'mute',
      'round',
      this.volumeInfo()
    )
  }
  // WebKit can skip implicit button stops when full keyboard access is off.
  // Explicit zeroes keep the normal DOM order and leave Tab to the browser.
  private tabStops(scope: HTMLElement) {
    for (const element of scope.querySelectorAll<HTMLElement>(
      'button:not([data-pin]),input[type=range],a[href]'
    ))
      element.tabIndex = 0
    if (this.state.shortcuts)
      scope.querySelector('[data-action=sound]')?.setAttribute('aria-keyshortcuts', 'M')
  }
  draw(j: Journey, layout: Layout) {
    this.dismissTip()
    const { screen, resume } = this.state
    document.documentElement.lang = this.state.language
    this.root.dataset.screen = screen
    this.root.dataset.mode = j.save.master ? 'master' : 'classic'
    this.root.dataset.calm = String(this.state.reduce)
    const name = j.level.name[this.lang]
    const master = this.savedBook(true),
      classic = this.savedBook(false)
    const blocked =
      j.save.master && j.districtEnd && !j.finale && !expertAccess(classic, master, j.district + 1).allowed
    const destination = blocked ? 'nextDistrict' : j.district === 0 ? 'toWest' : 'toSouth'
    const district = j.district === 0 && this.lang ? 'Old Town' : districts[j.district]
    const heading = district + ' · ' + (j.position + 1) + ' / ' + perDistrict
    const bar = `<nav class="system" aria-label="${this.text('controls')}">
      ${screen === 'cover' ? this.button('intro', 'voicedIntro', 'movie', 'control open-intro') : ''}${this.speaker()}${this.button('settings', 'settings', 'settings')}
      ${screen === 'cover' ? this.button('help', 'help', 'help') : screen === 'postcard' ? this.button('closeView', 'back', 'close') : this.button('pause', 'pause', 'pause')}
    </nav>`
    if (screen === 'cover') {
      const open = expertAvailable(classic, master)
      this.copy.innerHTML =
        bar +
        `
        <section class="cover">
          <header class="brand"><h1 lang="de"><span>Einmal</span><strong>Licht an,</strong><em>Köln</em></h1>
          <p class="motto">${this.text('motto')}</p></header>
          <div class="launch">
          <div class="modes" role="group" aria-label="${this.text('difficulty')}">
            <button type="button" data-action="classic" aria-pressed="${!j.save.master}" data-tip="${this.text('classicInfo')}">${this.text('classic')}</button>
            <button type="button" data-action="${open ? 'master' : 'unlock'}" ${open ? 'aria-pressed="' + !!j.save.master + '"' : 'aria-haspopup="dialog"'} data-tip="${this.text(open ? 'masterInfo' : 'unlockShort')}">${icon(open ? 'starMedal' : 'lock')}${this.text('master')}${open ? '' : '<span class="sr-only">, ' + this.text('locked') + '</span>'}</button>
          </div>
          ${this.button('start', resume ? (j.finale ? 'postcard' : j.districtEnd ? destination : 'resume') : 'go', blocked ? 'lock' : 'play', 'play')}
          ${this.button('log', 'log', 'book', 'plain')}
          </div>
        </section>`
    } else if (screen === 'reward') {
      const end = j.districtEnd
      const title = end ? this.text(j.finale ? 'ending' : j.district === 0 ? 'townEnd' : 'westEnd') : name
      const note = end
        ? this.text(j.finale ? 'finalNote' : j.district === 0 ? 'unlocked' : 'unlockedHarbour')
        : lines[j.save.index][this.lang]
      const area = Math.floor(master.solved / perDistrict)
      const offer = end && !j.save.master && expertAccess(classic, master, area).allowed
      const nextName =
        offer && j.district === area && !master.introduced[area]
          ? this.text('expertReady')
          : offer
            ? this.text('inExpert').replace('¥', label(area, this.lang))
            : ''
      const stamp = j.personal
        ? `<button class="result control" data-action="rank-${j.save.index}" data-tip="${this.text('podium')}">
          ${icon(j.perfect ? 'star' : 'trophy')}<span>${points(j.pattern, j.save)} ${this.text('points')}</span><span>${j.perfect ? this.text('reached') : movesTaken(j.save) + ' ' + this.text('moves')}</span>${icon('book')}</button>`
        : this.button('log', 'log', 'book', 'result control')
      this.copy.innerHTML =
        bar +
        stamp +
        `<section class="reward ${end ? 'final' : ''}">
        <h2>${title}</h2>
        ${end && !blocked ? `<p class="end-note">${note}</p>` : ''}
        <div class="reward-notes">
        <button class="plain place-link" data-action="${end ? 'album-' + j.district : 'place-' + j.save.index}" aria-haspopup="dialog">
          ${icon('map')}<span>${end ? this.text('album') + '<span class="album-district"> · ' + district + '</span>' : findText(j.save.index, this.lang)}</span>${icon('right')}
        </button>
        <button class="plain reward-letter" aria-haspopup="dialog" data-action="letter-${j.save.index}">${icon(j.pattern.post ? 'mail' : 'heart')}${this.text(j.pattern.post ? 'oneLetter' : 'readWish')}</button>
        </div>
        ${offer ? `<button class="control expert-ready" data-action="expert">${icon('starMedal')}${nextName}${icon('right')}</button>` : ''}
        ${blocked ? `<p class="blocked-next">${this.text('classicFirst').replace('¥', label(j.district + 1, this.lang))}</p>` : ''}
        <div class="reward-actions">
        ${j.finale ? this.button('postcard', 'postcard', 'plane', 'play') : blocked ? this.button('toClassic', 'returnClassic', 'play', 'play') : this.button('next', end ? destination : j.position === nightfall - 1 ? 'night' : 'next', 'play', 'play')}
        ${j.finale ? this.button('log', 'log', 'book', 'control') : end ? this.button('postcard', 'postcard', 'plane', 'control') : !j.perfect ? this.button('again', 'tryAgain', 'reset', 'control') : ''}
        </div></section>`
      this.say(title + '. ' + note + ' ' + findText(j.save.index, this.lang))
    } else if (screen === 'postcard') {
      this.copy.innerHTML =
        bar +
        `
        <div class="postcard"><p>${this.text('orbit')}</p>
        ${this.button('photo', 'photo', 'camera', 'control')}</div>`
    } else {
      this.copy.innerHTML =
        bar +
        `
        <section class="chapter">
          <div class="medal">${icon(j.position < nightfall ? 'sun' : 'moon')}</div>
          <div class="heading">
            <div class="chapter-number">${j.save.master ? '<span class="mode-badge" data-tip="' + this.text('master') + '">' + icon('starMedal') + '<span class="sr-only">' + this.text('master') + '</span></span>' : ''}${heading}</div>
            <h2>${name}</h2>
          </div>
        </section>
        <div id="targets" role="group" aria-label="${name}" tabindex="-1">
          ${layout.pins.map((_, i) => `<button class="target" data-pin="${i}"></button>`).join('')}
        </div>
        <div class="tally"></div>
        <div class="controls">
          <div class="prompt"></div>
          <div class="actions">
            ${this.button('undo', 'undo', 'undo', 'control')}
            ${this.button('reset', 'reset', 'rewind')}
            ${this.button('hint', 'hint', 'bulb', 'control')}
          </div>
        </div>`
      this.position(layout)
      this.refresh(j)
      this.say(name + '. ' + this.instruction(j) + ' ' + this.progressText(j))
    }
    this.tabStops(this.copy)
    if (screen === 'cover') this.spaceTitle()
  }
  private spaceTitle() {
    const motto = this.copy.querySelector<HTMLElement>('.motto')
    const city = this.copy.querySelector<HTMLElement>('.brand h1 em')
    if (!motto || !city) return
    motto.style.removeProperty('margin-top')
    if (!matchMedia('(max-aspect-ratio: 104/100)').matches) return
    // CSS transforms and the letterpress shadow extend beyond the grid row.
    // Use the rendered lower corner of the K, including the shadow.
    const bottom = city.getBoundingClientRect().bottom + parseFloat(getComputedStyle(city).fontSize) * 0.13
    const missing = Math.ceil(bottom + 14 - motto.getBoundingClientRect().top)
    if (missing > 0) motto.style.marginTop = missing + 'px'
  }
  focusBoard() {
    // Restore the start of the button group, without preselecting a route.
    // Tab can otherwise move from the closed dialog straight to browser chrome.
    this.copy.querySelector<HTMLElement>('#targets')?.focus({ preventScroll: true })
  }
  bounds() {
    const top = this.copy.querySelector('.tally')?.getBoundingClientRect().bottom
    const bottom = this.copy.querySelector('.controls')?.getBoundingClientRect().top
    return top && bottom ? { top, bottom } : undefined
  }
  position(layout: Layout) {
    if (this.state.screen === 'cover') this.spaceTitle()
    const cue = this.copy.querySelector('.audio-cue')
    if (cue) {
      const host = this.cueHost()
      if (host && cue.parentElement !== host) host.append(cue)
    }
    this.copy.querySelectorAll<HTMLButtonElement>('.target').forEach((el, i) => {
      const p = layout.pins[i]
      const d = Math.max(44, Math.round(layout.r * 2.88))
      el.style.cssText = `width:${d}px;height:${d}px;left:${p.x}px;top:${p.y}px;--pin:${layout.r}px`
    })
  }
  refresh(j: Journey) {
    this.dismissTip()
    const status = this.copy.querySelector('.tally')
    if (!status) return
    const light = j.current.light
    const options = j.options
    this.copy.querySelectorAll<HTMLElement>('.target').forEach((el, i) => {
      const current = j.current.pin === i,
        available = options.some((o) => o.to === i)
      const label = [this.text('pin') + ' ' + (i + 1)]
      if (current) label.push(this.text('selected'))
      if (available) label.push(this.text('available'))
      if (j.pattern.switches.includes(i)) label.push(this.text('switch'))
      const wish = j.pattern.hearts.indexOf(i)
      if (wish >= 0) {
        const taken = closed(j.pattern, j.current, i)
        label.push(
          j.pattern.post ? this.text('heart') + ' ' + (wish + 1) : this.text(taken ? 'wishReady' : 'wish')
        )
        el.classList.add('wish')
        el.textContent = !taken && j.pattern.post ? String(wish + 1) : ''
      }
      if (j.pattern.post?.letter === i) label.push(this.text('letter'))
      if (!current && closed(j.pattern, j.current, i)) label.push(this.text('sealed'))
      el.setAttribute('aria-label', label.join(', '))
      el.setAttribute('aria-disabled', String(!available))
      el.tabIndex = available ? 0 : -1
      if (available) el.setAttribute('aria-keyshortcuts', 'Enter Space')
      else el.removeAttribute('aria-keyshortcuts')
      el.classList.toggle('open', available)
      if (current) el.setAttribute('aria-current', 'step')
      else el.removeAttribute('aria-current')
    })
    const { post, hearts } = j.pattern
    const steps = movesTaken(j.save)
    const total = collected(j.pattern, j.current)
    const ordered = inOrder(j.pattern, j.save.route)
    const label = post
      ? this.text('hearts') + ', ' + this.text(ordered ? 'ordered' : 'otherOrder')
      : this.text('wish')
    const tip = this.text(post ? 'orderBonus' : total ? 'wishReady' : 'wishTip')
    const extra =
      !post && j.save.undone
        ? `<span class="goal-count">${steps} ${this.text(steps === 1 ? 'move' : 'moves')}</span>`
        : ''
    status.classList.add('postal')
    status.innerHTML =
      `<span class="meter">${j.save.route.length} / ${j.pattern.edges.length} ${this.text('stitches')}</span>
      <span class="hearts${post ? '' : ' single'}" data-tip="${tip}"><span class="sr-only">${label}</span>${icon('heart')}<span>${total} / ${hearts.length}</span>${post && ordered ? icon('starMedal') : ''}${extra}</span>` +
      (j.position >= nightfall
        ? `<span class="lit ${light}">${icon(light === 'gold' ? 'star' : 'moon')}${this.text(light)}</span>`
        : '')
    for (const action of ['undo', 'reset']) {
      const el = this.copy.querySelector<HTMLButtonElement>('[data-action=' + action + ']')!
      el.disabled = !j.save.route.length || j.complete
      el.classList.toggle('nudge', j.stranded && action === 'undo')
    }
    this.offerRewind(j)
    const prompt = this.copy.querySelector('.prompt')!
    prompt.classList.remove('wish-note')
    prompt.textContent = this.instruction(j)
    prompt.classList.toggle('danger', j.stranded)
    if (j.stranded) this.say(prompt.textContent)
  }
  offerRewind(j: Journey) {
    const button = this.copy.querySelector<HTMLButtonElement>('[data-action=hint]')
    if (!button) return
    const guide = j.guidance,
      n = guide?.undo ?? 0
    const label = n ? this.text('rewind').replace('¥', String(n)) : this.text('hint')
    button.innerHTML =
      icon(n ? 'undo' : 'bulb') +
      label +
      (!n
        ? ` <span class="stock">${j.remaining}</span><span class="sr-only"> ${this.text('hintCount')}</span>`
        : '')
    const undo = this.copy.querySelector<HTMLButtonElement>('[data-action=undo]')!
    if (this.state.shortcuts) {
      button.insertAdjacentHTML('beforeend', '<kbd aria-hidden="true">H</kbd>')
      if (!undo.querySelector('kbd'))
        undo.insertAdjacentHTML('beforeend', '<kbd aria-hidden="true">Z</kbd>')
    }
    button.classList.toggle('nudge', Boolean(n))
    button.disabled = (!j.remaining && !guide) || j.complete
    button.dataset.tip = n ? label : this.text('hintTip').replace('¥', String(j.remaining))
    button.removeAttribute('aria-label')
    undo.setAttribute('aria-keyshortcuts', this.state.shortcuts ? 'Z Backspace' : 'Backspace')
    if (this.state.shortcuts) button.setAttribute('aria-keyshortcuts', 'H')
    else button.removeAttribute('aria-keyshortcuts')
  }
  instruction(j: Journey) {
    if (j.stranded) return this.text(j.remaining || j.guidance ? 'stuck' : 'undoFree')
    if (j.complete) return this.text('complete')
    if (ready(j.pattern, j.current)) return this.text('toPost')
    if (j.pattern.post) {
      const n = collected(j.pattern, j.current)
      if (n === j.pattern.hearts.length) return this.text('moreSeams')
      if (n && !inOrder(j.pattern, j.save.route) && j.pattern.hearts.includes(j.current.pin))
        return this.text('orderOff')
    }
    if (j.save.master && j.save.index === 0) return this.text('masterFirst')
    if (j.save.master && j.save.index === 8) return this.text('nightHelp')
    if (j.save.index === 0 && !j.save.route.length)
      return this.text(matchMedia('(pointer:coarse)').matches ? 'firstTap' : 'choose')
    if (j.save.index === 0 && !collected(j.pattern, j.current)) return this.text('firstWish')
    return this.text(instructions[j.save.index])
  }
  progressText(j: Journey) {
    const { pattern, current, save } = j
    const details = [
      this.text('pin') + ' ' + (current.pin + 1),
      save.route.length + ' / ' + pattern.edges.length + ' ' + this.text('stitches'),
    ]
    if (j.position >= nightfall) details.push(this.text(current.light))
    details.push(
      collected(pattern, current) +
        ' / ' +
        pattern.hearts.length +
        ' ' +
        this.text(pattern.post ? 'hearts' : 'wish')
    )
    if (!inOrder(pattern, save.route)) details.push(this.text('otherOrder'))
    return details.join('. ')
  }
  wish(j: Journey, number: number) {
    const { sender, text } = wishes(j.save.index, this.lang)[number]
    this.notice(this.lang ? '“' + text + '” – ' + sender : '„' + text + '“ – ' + sender)
    this.copy.querySelector('.prompt')?.classList.add('wish-note')
    this.say(this.live.textContent + '. ' + this.progressText(j))
  }
  notice(text: string, danger = false) {
    const el = this.copy.querySelector('.prompt, .postcard p')
    if (el) {
      el.classList.remove('wish-note')
      el.textContent = text
      el.classList.toggle('danger', danger)
    }
    this.say(text)
  }
  say(text: string) {
    this.live.textContent = text
  }
  storyFrame() {
    this.storyBounds ??= this.popup.querySelector('.story-view')!.getBoundingClientRect()
    return this.storyBounds
  }
  updateStory() {
    this.storyBounds = undefined
    if (this.state.story) paintStory(this.popup, this.lang, this.state.story)
  }
  testStatus(id?: Word) {
    const status = this.popup.querySelector<HTMLElement>('.test-result')
    if (!status) return
    status.textContent = this.text(id ?? 'audioSample')
    if (id) status.scrollIntoView({ block: 'nearest' })
  }
  private cueHost() {
    const { panel, screen } = this.state
    if (panel === 'intro') return this.popup.querySelector('.cinema-top')
    if (screen !== 'cover' || panel) return null
    return this.copy.querySelector(
      matchMedia('(max-aspect-ratio: 104/100)').matches ? '.launch' : '.system'
    )
  }

  audioCue(show: boolean) {
    const host = this.cueHost()
    const previous = this.root.querySelector('.audio-cue')
    if (show && previous && previous.parentElement === host) return
    previous?.remove()
    if (show && host) {
      const cue = document.createElement('span')
      cue.className = 'audio-cue'
      cue.setAttribute('role', 'status')
      cue.innerHTML = `<span aria-hidden="true">${this.text('tapForAudio')}</span><span class="sr-only">${this.text('inputAudio')}</span>`
      host.append(cue)
    }
    this.changeAudio()
  }
  changeAudio() {
    const speaker = this.copy.querySelector<HTMLButtonElement>('[data-action=mixer]')
    if (speaker) {
      speaker.innerHTML = icon(this.state.sound ? 'volume' : 'mute')
      speaker.dataset.tip = this.volumeInfo()
    }
    const toggle = this.popup.querySelector<HTMLButtonElement>('[data-action=sound]')
    if (toggle) {
      const showState = this.state.panel === 'intro'
      const on = this.state.sound
      const pending = showState && !!this.popup.querySelector('.audio-cue')
      const label = this.text(on && !pending ? 'soundOff' : 'soundOn')
      const statusIcon = on && !pending ? 'volume' : 'mute'
      const actionIcon = on ? 'mute' : 'volume'
      const caption = this.text(on ? 'soundKeyOff' : 'soundKeyOn')
      toggle.innerHTML = icon(showState ? statusIcon : actionIcon) + (showState ? '' : caption)
      toggle.dataset.tip = label
      toggle.setAttribute('aria-label', showState ? label : caption)
    }
  }

  modal(j: Journey) {
    this.dismissTip()
    const { panel, reduce, saved, area, entry, districtPage, place } = this.state
    const d = this.popup,
      before = document.activeElement as HTMLElement | null
    this.root.dataset.calm = String(reduce)
    if (panel === 'intro') d.setAttribute('aria-describedby', 'story-text')
    else d.removeAttribute('aria-describedby')
    const previous = this.lastPanel
    this.lastPanel = panel
    if (!panel) {
      this.changeAudio()
      this.focusTrail.clear()
      if (d.open) {
        d.close()
        d.replaceChildren()
        const previousButton = this.oldFocus && this.copy.querySelector<HTMLElement>(this.oldFocus)
        if (previousButton) previousButton.focus({ preventScroll: true })
        else if (this.state.screen === 'play') this.focusBoard()
      }
      return
    }
    const back = previous !== panel ? this.focusTrail.get(panel) : null
    if (!d.open) {
      this.oldFocus = before?.dataset.action
        ? '[data-action="' + before.dataset.action + '"]'
        : before?.dataset.pin
          ? '[data-pin="' + before.dataset.pin + '"]'
          : ''
    } else if (previous && previous !== panel && before?.dataset.action && d.contains(before)) {
      this.focusTrail.set(previous, { action: before.dataset.action, scroll: d.scrollTop })
    }
    this.focusTrail.delete(panel)
    d.dataset.panel = panel
    if (panel === 'backup') {
      backup(d, j.save, saved, this.lang, this.restore, this.savedBook)
      this.tabStops(d)
      return
    }
    let focus = '#panel-heading'
    if (panel === 'intro' && this.state.story) {
      d.innerHTML = storyPage(this.lang, this.state.story)
      this.updateStory()
      this.changeAudio()
    } else if (panel === 'log') {
      d.innerHTML = logbook(j, area, this.lang, this.found, this.savedBook(false))
      focus = '.zone[aria-pressed=true]'
    } else if (panel === 'rank') {
      d.innerHTML = ranking(j, entry, this.lang)
      focus = '.play'
    } else if (panel === 'welcome') {
      d.innerHTML = welcome(j, this.lang)
      focus = '.play'
    } else if (panel === 'letter') {
      d.innerHTML = openedLetter(entry, this.lang, j.save.solved)
      focus = '.control'
    } else if (panel === 'album') {
      d.innerHTML = albumPage(districtPage, place, this.found, this.lang)
    } else {
      d.innerHTML = menuPage(
        j,
        this.state,
        this.lang,
        expertAccess(this.savedBook(false), this.savedBook(true), this.state.locked).local
      )
      if (panel === 'mixer') focus = 'input'
      if (panel === 'settings') focus = '[aria-pressed=true]'
      if (panel === 'guide') focus = '.guide-pages [aria-pressed=true]'
      if (panel === 'pause') focus = '.play'
      if (panel === 'confirm') focus = '.pane-actions .control'
      if (panel === 'unlock') focus = '.play'
    }
    this.tabStops(d)
    if (!d.open) d.showModal()
    d.scrollTop = back?.scroll ?? 0
    const last = back && d.querySelector<HTMLElement>('[data-action="' + back.action + '"]')
    const target = last || d.querySelector<HTMLElement>(focus)
    target?.focus({ preventScroll: true })
    if (panel === 'log') {
      const rows = d.querySelector('.entries')
      const row =
        last?.closest<HTMLElement>('.row') ??
        rows?.querySelector<HTMLElement>('.current,button:not(:disabled):last-child') ??
        Array.from(rows?.querySelectorAll<HTMLElement>('.row:enabled') ?? []).at(-1)
      if (rows && row) rows.scrollTop = row.offsetTop - (rows.clientHeight - row.offsetHeight) * 0.5
    }
  }
}
