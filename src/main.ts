import './ui/style.css'
import './ui/panels.css'
import './ui/flight-book.css'
import './ui/post.css'
import './ui/modes.css'
import './ui/controls.css'
import './ui/album.css'
import './ui/cinema.css'
import './ui/preferences.css'
import { Story, storyKey } from './game/story.ts'
import { storyExit } from './ui/story.ts'
import { initialSound, Playback } from './ui/audio.ts'
import { soundNotice } from './ui/overture.ts'
import { Stage } from './art/stage.ts'
import { paint, type Aim } from './art/pattern.ts'
import { districts, perDistrict } from './game/levels.ts'
import { closed, ready } from './game/stitch.ts'
import {
  Journey,
  discoveries,
  expertAvailable,
  expertAccess,
  restart,
  empty,
  recover,
  combine,
  legacyKey,
  previousKey,
  preferenceKey,
  saveKey,
  modeKey,
  masterKey,
  type Save,
} from './game/session.ts'
import { MusicBox, defaultVolume } from './game/music.ts'
import { clamp } from './art/loom.ts'
import { layout, type Layout, type XY } from './ui/layout.ts'
import { Hud, type Display, type Panel } from './ui/hud.ts'
import { connect } from './ui/input.ts'
import { chooseLanguage, initialLanguage, words, type Word } from './ui/words.ts'

function read(id: string) {
  try {
    return JSON.parse(localStorage.getItem(id) ?? 'null')
  } catch {
    return null
  }
}
function write(id: string, value: unknown) {
  try {
    localStorage.setItem(id, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
function readJourneys() {
  const classic = recover(read(saveKey)) ?? recover(read(previousKey)) ?? recover(read(legacyKey))
  const master = recover(read(masterKey))
  const books = { classic: classic?.master ? null : classic, master: master?.master ? master : null }
  const expert = read(modeKey) === 'master' && expertAvailable(books.classic, books.master)
  const save = expert ? books.master : books.classic
  return { books, journey: new Journey(save ?? empty(expert)), resume: Boolean(save) }
}
const prefs = read(preferenceKey)
// Migrate the untouched development preset without overriding custom levels.
const oldPreset = !prefs?.mixVersion && prefs?.music === 79 && prefs?.effects === 86
function volume(value: unknown) {
  if (oldPreset) return defaultVolume
  return typeof value === 'number' && Number.isFinite(value)
    ? clamp(Math.round(value), 0, 100)
    : defaultVolume
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
// Script blockers can leave scripting enabled but refuse the module,
// in which case a noscript element would never appear.
document.getElementById('script-help')?.remove()
const loading = document.getElementById('loading')!
const canvas = document.querySelector('canvas')!
const fresh = (): Aim => ({ over: -1, cursor: null, tip: -1, tug: null, flight: null, miss: -1, wobble: 0 })

class FlightGame {
  readonly state: Display
  readonly hud: Hud
  readonly stage: Stage
  private music = new MusicBox()
  private playback: Playback
  private noticeFrame?: (dt: number) => boolean
  private exit?: ReturnType<typeof storyExit>
  private panels: Panel[] = []
  private album?: { district: number; screen: Display['screen']; panels: Panel[] }
  private last = performance.now()
  private countdown = 0
  private reject = 0
  private notice = 0
  private dirty = true
  private instant = true
  private blocked = false
  // Keep the inactive journey in memory as well, even with storage disabled.
  private books: { classic: Save | null; master: Save | null }
  journey: Journey
  layout: Layout
  aim = fresh()
  constructor() {
    const { books, journey, resume } = readJourneys()
    this.books = books
    this.journey = journey
    const requested = new URLSearchParams(location.search).get('lang')
    const preference = prefs?.language
    const languageChoice =
      requested === 'de' || requested === 'en'
        ? requested
        : preference === 'de' || preference === 'en'
          ? preference
          : 'auto'
    this.state = {
      screen: 'cover',
      language: initialLanguage(preference),
      languageChoice,
      panel: null,
      guide: 'controls',
      shortcuts: prefs?.shortcuts !== false,
      place: -1,
      districtPage: 0,
      locked: 0,
      reduce: typeof prefs?.reduce === 'boolean' ? prefs.reduce : reduced.matches,
      sound: initialSound(),
      music: volume(prefs?.music),
      effects: volume(prefs?.effects),
      saved: true,
      resume,
      area: this.journey.district,
      entry: this.journey.save.index,
    }
    this.hud = new Hud(
      this.state,
      (file) => {
        const mode = file.master ? 'master' : 'classic'
        this.album = undefined
        this.journey = new Journey(combine(this.books[mode] ?? empty(file.master), file))
        write(modeKey, mode)
        this.save()
        this.show('cover')
        this.book('log')
      },
      (master) => this.books[master ? 'master' : 'classic'] ?? empty(master)
    )
    this.playback = new Playback(this.music, this.state, this.hud, () => this.storePreferences())
    this.playback.onBackgroundFrame = (dt) => this.advanceIntro(dt, false)
    this.layout = layout(innerWidth, innerHeight, this.journey.pattern)
    this.stage = new Stage(canvas)
    this.show('cover')
    this.hud.popup.addEventListener('cancel', (e) => {
      if (!e.cancelable) return
      e.preventDefault()
      this.action('close')
    })
    this.hud.popup.addEventListener('close', () => {
      if (!this.hud.popup.open && this.state.panel) this.action('close')
    })
    this.hud.popup.addEventListener('click', (e) => {
      if (e.target === this.hud.popup) this.action('close')
    })
    addEventListener('resize', () => this.resize())
    void document.fonts.ready.then(() => this.resize())
    document.addEventListener('visibilitychange', () => {
      this.last = performance.now()
      this.changed()
    })
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault()
      this.blocked = true
      loading.textContent = this.hud.text('lost')
      loading.hidden = false
      this.playback.block(true)
    })
    canvas.addEventListener('webglcontextrestored', () => {
      this.last = performance.now()
      this.blocked = false
      loading.hidden = true
      this.resize()
      this.playback.block(false)
    })
    if (this.state.sound && this.state.music > 0 && window.AudioContext) {
      if (this.firstVisit) this.music.preloadVoices(this.hud.lang)
      this.noticeFrame = soundNotice(
        this.hud, this.state, () => this.playback.toggle(), () => this.playback.waitingForInput
      )
    } else this.begin()
    this.last = performance.now()
    this.render(this.last)
    loading.hidden = true
  }
  private get firstVisit() {
    return !this.books.classic && !this.books.master && read(storyKey) !== true
  }
  private begin() {
    connect(this.hud.root, this)
    if (this.firstVisit) {
      this.startStory(true)
      // A reload mid-story should return to the title without starting a flight.
      write(storyKey, true)
    }
  }
  private resize() {
    this.layout = layout(innerWidth, innerHeight, this.journey.pattern, this.hud.bounds())
    this.hud.position(this.layout)
    this.stage.resize()
    if (this.state.story) this.hud.updateStory()
    if (this.state.screen === 'play') this.stage.stitch(this.journey, this.layout)
    this.instant = true
    this.changed()
  }
  private show(screen: Display['screen']) {
    this.playback.clear()
    this.state.screen = screen
    this.state.panel = null
    this.panels = []
    this.hud.modal(this.journey)
    this.aim = fresh()
    this.notice = this.countdown = this.reject = 0
    this.stage.turn = 0
    this.stage.pitch = 0.449
    this.stage.zoom = 1
    this.layout = layout(innerWidth, innerHeight, this.journey.pattern)
    this.hud.draw(this.journey, this.layout)
    if (screen === 'play') {
      this.layout = layout(innerWidth, innerHeight, this.journey.pattern, this.hud.bounds())
      this.hud.position(this.layout)
      this.stage.stitch(this.journey, this.layout)
      this.indicate(false)
    } else this.stage.clearGame()
    this.sceneMusic()
    this.playback.sync(screen === 'play')
    this.changed()
  }
  private sceneMusic() {
    const index = this.album ? (this.album.district + 1) * perDistrict - 1 : this.journey.save.index
    this.music.setScene(
      index,
      !!this.album || this.journey.complete,
      this.state.screen === 'cover' ? 'cover' : 'flight'
    )
  }
  private save() {
    const save = this.journey.save
    this.books[save.master ? 'master' : 'classic'] = save
    this.state.saved = write(save.master ? masterKey : saveKey, save)
    this.state.resume = true
  }
  private chooseMode(mode: 'classic' | 'master') {
    if (mode === 'master' && !expertAvailable(this.books.classic, this.books.master)) {
      this.showLock(0)
      return
    }
    const save = this.books[mode]
    this.journey = new Journey(save ?? empty(mode === 'master'))
    this.state.resume = Boolean(save)
    this.state.area = this.journey.district
    this.state.entry = this.journey.save.index
    this.state.saved = write(modeKey, mode)
    this.show('cover')
    this.hud.root
      .querySelector<HTMLButtonElement>('[data-action="' + mode + '"]')
      ?.focus({ preventScroll: true })
    this.hud.say(this.hud.text(mode) + '. ' + this.hud.text('separateBooks'))
  }
  private showLock(area: number) {
    this.state.locked = area
    this.panel('unlock')
  }
  private allowed(index: number) {
    const j = this.journey
    if (!j.save.master) return true
    const area = Math.floor(index / perDistrict)
    if (expertAccess(this.books.classic, j.save, area).allowed) return true
    this.showLock(area)
    return false
  }
  private advance() {
    const j = this.journey
    if (!j.complete || j.finale || !this.allowed(j.save.index + 1)) return
    if (j.next()) this.depart()
  }
  // Start the next unfinished flight in the other log. Switching logs never
  // overwrites a draft or skips ahead to a still locked district.
  private changeJourney(mode: 'classic' | 'master') {
    const { classic, master } = this.books
    const book = this.books[mode]
    const firstOpen = book?.solved ?? 0
    const area = Math.floor(firstOpen / perDistrict)
    if (
      mode === 'master' &&
      firstOpen < this.journey.levels.length &&
      !expertAccess(classic, master, area).allowed
    ) {
      this.showLock(area)
      return
    }
    this.chooseMode(mode)
    if (firstOpen === this.journey.levels.length) this.book('log')
    else if (this.journey.select(firstOpen)) this.depart()
  }
  private storePreferences() {
    const { languageChoice: language, reduce, shortcuts, music, effects } = this.state
    write(preferenceKey, { language, reduce, shortcuts, music, effects, mixVersion: 1 })
  }
  private startStory(firstFlight = false) {
    this.state.story = new Story(firstFlight, this.state.reduce)
    this.music.conversation(this.hud.lang)
    this.music.setScene(0, false, 'story')
    this.panel('intro')
  }
  private finishStory(story: Story, skipped = false) {
    this.music.speak()
    const leave = () => this.leaveStory(story, skipped)
    if (this.state.reduce) leave()
    else this.exit = storyExit(skipped, leave)
  }
  private leaveStory(story: Story, skipped: boolean) {
    this.state.story = undefined
    this.instant = true
    if (story.firstFlight) {
      // A second tab can start or import a journey while this intro is
      // still open. Do not write an empty first flight over its progress.
      const { books, journey, resume } = readJourneys()
      if (books.classic || books.master) {
        this.books = books
        this.journey = journey
        this.state.resume = resume
        this.state.area = journey.district
        this.state.entry = journey.save.index
        this.show('cover')
      } else if (!skipped) {
        this.depart(false)
        this.hud.focusBoard()
        return
      } else {
        this.sceneMusic()
        this.panel(null, false)
      }
      this.hud.root.querySelector<HTMLButtonElement>('[data-action=start]')?.focus({ preventScroll: true })
      return
    }
    this.sceneMusic()
    this.panel(this.panels.pop() ?? null, false)
  }
  private controlStory(action: string, story: Story) {
    if (action === 'close' || action === 'story-skip') return this.finishStory(story, true)
    if (action === 'story-pause') {
      story.paused = !story.paused
      this.playback.sync()
    } else return
    this.hud.updateStory()
    this.changed()
  }
  private panel(next: Panel, remember = true) {
    if (remember && this.state.panel && next !== this.state.panel) this.panels.push(this.state.panel)
    this.playback.clear()
    this.state.panel = next
    this.hud.modal(this.journey)
    this.playback.sync(next === 'intro' && !this.state.story?.firstFlight)
    this.changed()
  }
  private depart(chime = true) {
    this.save()
    this.show('play')
    const j = this.journey
    if ((j.district > 0 || j.save.master) && !j.save.introduced[j.district]) this.panel('welcome')
    else if (chime) this.music.hint()
  }
  private tell(id: Word, danger = false, num = 0) {
    this.notice = 3.111
    this.hud.notice(this.hud.text(id).replace('¥', String(num)), danger)
    this.changed()
  }
  private invalidFlight(to: number): Word {
    const j = this.journey
    const { pattern, current } = j
    if (pattern.post?.letter === to && !ready(pattern, current)) {
      return j.stranded ? 'blockedLetter' : 'beforeLetter'
    }
    if (j.stranded) return j.remaining ? 'stuck' : 'undoFree'
    const edge = pattern.edges.findIndex(
      ({ a, b }) => (a === current.pin && b === to) || (b === current.pin && a === to)
    )
    if (edge < 0) return 'far'
    if (closed(pattern, current, to)) return 'revisit'
    if (current.mask & (1 << edge)) return 'used'
    const seam = pattern.edges[edge]
    if (seam.wind) return 'wind'
    return seam.light === 'blue' ? 'wrongBlue' : 'wrongGold'
  }
  move(to: number, dragged = false) {
    const j = this.journey
    if (this.exit || this.state.screen !== 'play' || this.state.panel || j.complete || to === j.current.pin)
      return
    const from = j.current.pin
    const color = paint(j)
    const prevLight = j.current.light
    if (!j.move(to)) {
      this.reject = 0.403
      this.aim.miss = to
      this.tell(this.invalidFlight(to), true)
      this.music.miss()
      return
    }
    this.aim = fresh()
    if (!this.state.reduce) this.aim.flight = { from, to, time: dragged ? 0.415 : 0, color, undo: false }
    this.music.stitch(
      j.save.route.length - 1,
      (this.layout.pins[to].x / innerWidth) * 1.6 - 0.61,
      prevLight !== j.current.light,
      j.current.light === 'blue'
    )
    const wish = j.pattern.hearts.indexOf(to)
    if (wish >= 0) this.music.heart(j.current.light)
    this.save()
    this.hud.refresh(j)
    this.changed()
    this.notice = 0
    if (j.complete) this.countdown = this.state.reduce ? 0.167 : 1.291
    else if (!j.stranded) {
      if (wish >= 0) {
        this.hud.wish(j, wish)
        this.notice = j.pattern.post ? 3.3 : 4.6
      } else {
        this.hud.say(this.hud.progressText(j))
      }
    }
  }
  private undo(all = false) {
    const j = this.journey
    if (j.complete || (!j.save.route.length && !all)) return
    const from = j.current.pin
    if (all && !window.confirm(this.hud.text('confirmReset'))) return
    if (all) j.select(j.save.index, true)
    else j.undo()
    this.aim = fresh()
    if (!all && !this.state.reduce)
      this.aim.flight = { from, to: j.current.pin, color: paint(j), time: 0, undo: true }
    this.music.undo()
    this.notice = this.reject = 0
    this.save()
    this.hud.refresh(j)
    this.hud.say(this.hud.text(all ? 'reset' : 'undoTip') + '. ' + this.hud.progressText(j))
    this.changed()
  }
  private indicate(focus: boolean) {
    const j = this.journey,
      help = j.guidance
    if (!help) return
    this.hud.offerRewind(j)
    this.aim.tip = help.undo ? -1 : help.to
    if (help.undo) {
      this.tell(help.undo > 1 ? 'undoMany' : 'undoHint', false, help.undo)
      this.notice = 0
    } else {
      this.tell('missedOrder' in help ? 'orderHint' : 'suggested', false, j.remaining)
      if (focus)
        this.hud.root
          .querySelector<HTMLButtonElement>('[data-pin="' + help.to + '"]')
          ?.focus({ preventScroll: true })
    }
  }
  private hint() {
    const j = this.journey
    if (j.guidance?.undo) {
      j.rewindHint()
      this.aim = fresh()
      this.music.undo()
      this.hud.refresh(j)
    } else if (!j.help()) {
      if (!j.remaining) this.tell('noHints')
      return
    }
    this.save()
    this.music.hint()
    this.indicate(true)
  }

  private book(action: string) {
    const s = this.state,
      j = this.journey
    const [kind, key] = action.split('-'),
      n = Number(key)
    if ((kind === 'album' || kind === 'place') && Number.isInteger(n) && n >= 0) {
      const area = kind === 'album' ? n : Math.floor(n / perDistrict)
      const seen = Math.max(discoveries(this.books.classic), discoveries(this.books.master))
      if (
        !districts[area] ||
        (kind === 'place' && n >= seen) ||
        (kind === 'album' && area * perDistrict >= seen)
      )
        return
      s.districtPage = area
      s.place = kind === 'album' ? -1 : n
      const opened = s.panel !== 'album'
      this.panel('album', opened)
      if (opened) this.music.unfold()
    } else if (kind === 'log') {
      s.area = j.district
      this.panel('log')
    } else if (kind === 'zone' && districts[n]) {
      s.area = n
      this.panel('log', false)
    } else if (kind === 'rank' && n >= 0 && n < j.save.solved) {
      s.entry = n
      this.panel('rank')
    } else if (
      kind === 'letter' &&
      n >= 0 &&
      n < j.save.solved &&
      (n < perDistrict || j.save.records[n]?.length)
    ) {
      s.entry = n
      this.panel('letter')
      this.music.unfold()
    } else if (kind === 'ranksBack') {
      s.area = Math.floor(s.entry / perDistrict)
      if (this.panels.at(-1) === 'log') this.panels.pop()
      this.panel('log', false)
    } else if (kind === 'choose' || kind === 'retry') {
      const retry = kind === 'retry' || (n === j.save.index && j.complete)
      if (Number.isInteger(n) && j.levels[n] && this.allowed(n) && j.select(n, retry)) this.depart()
    } else if (kind === 'view' && districts[n] && j.save.solved >= (n + 1) * perDistrict) {
      this.album = { district: n, screen: s.screen, panels: [...this.panels] }
      this.show('postcard')
    }
  }
  action(action: string) {
    if (this.exit) return
    const s = this.state,
      j = this.journey
    const language = action === 'lang-de' || action === 'lang-en' || action === 'lang-auto'
    if (s.story && action !== 'sound' && !language) return this.controlStory(action, s.story)
    if (action === 'intro') return this.startStory()
    if (action === 'audioTest') return this.playback.test()
    if (s.screen === 'cover' && !s.panel && (action === 'classic' || action === 'master')) {
      this.chooseMode(action)
      return
    }
    this.book(action)
    if (action === 'settings' || action === 'preferences') this.panel('settings')
    if (action === 'unlock') this.showLock(0)
    if (action === 'expert' && s.screen === 'reward' && j.districtEnd && !j.save.master)
      this.changeJourney('master')
    if (action === 'toClassic') this.changeJourney('classic')
    if (action === 'mixer') this.panel('mixer')
    if (action === 'backup') this.panel('backup')
    if (action === 'pause') this.panel('pause')
    if (action === 'help' || action === 'controls') {
      s.guide = 'controls'
      this.panel('guide')
    }
    if (action.startsWith('guide-') && s.panel === 'guide') {
      const page = action.slice(6)
      if (page === 'controls' || page === 'rules' || page === 'about') {
        s.guide = page
        this.panel('guide', false)
      }
    }
    if (action === 'new') this.panel('confirm')
    if (action === 'close') {
      if (s.panel === 'welcome') {
        j.save.introduced[j.district] = true
        this.save()
      }
      this.panel(this.panels.pop() ?? null, false)
    }
    if (action === 'sound') {
      this.playback.toggle()
      if (s.sound && !s.story) this.music.hint()
    }
    if (language || action === 'motion' || action === 'shortcuts') {
      if (language) {
        const previous = s.language
        s.languageChoice = action === 'lang-auto' ? 'auto' : action === 'lang-de' ? 'de' : 'en'
        s.language = chooseLanguage(s.languageChoice, navigator.language || navigator.languages?.[0] || '')
        if (s.story && previous !== s.language) {
          this.music.conversation(this.hud.lang)
          s.story.retell()
        }
        const url = new URL(location.href)
        if (url.searchParams.has('lang')) {
          url.searchParams.delete('lang')
          try {
            history.replaceState(history.state, '', url)
          } catch {
            /* Local files may restrict URL updates. */
          }
        }
      } else if (action === 'shortcuts') s.shortcuts = !s.shortcuts
      else s.reduce = !s.reduce
      this.hud.draw(j, this.layout)
      this.playback.clear()
      this.resize()
      this.hud.modal(j)
      if (s.story) this.playback.sync(true)
      else if (s.screen === 'play') this.indicate(false)
      const host = s.panel ? this.hud.popup : this.hud.root
      host
        .querySelector<HTMLButtonElement>('[data-action="' + action + '"]')
        ?.focus({ preventScroll: true })
    }
    if (language || ['shortcuts', 'motion'].includes(action)) this.storePreferences()
    if (action === 'restart') {
      this.journey = new Journey(restart(j.save, this.books.classic))
      this.depart()
    }
    if (action === 'start') {
      if (j.finale) this.show('postcard')
      else if (j.districtEnd) this.advance()
      else if (j.complete) this.show('reward')
      else this.depart()
    }
    if (action === 'next') this.advance()
    if (action === 'again' && j.complete && j.select(j.save.index, true)) this.depart()
    if (action === 'home') {
      this.show('cover')
      this.hud.say(this.hud.text(s.saved ? 'saved' : 'unsaved'))
    }
    if (action === 'postcard' && j.districtEnd) this.show('postcard')
    if (action === 'closeView') {
      const book = this.album
      this.album = undefined
      if (book) {
        this.show(book.screen === 'play' && j.complete ? 'reward' : book.screen)
        this.panels = book.panels
        this.panel('log', false)
      } else this.show('reward')
    }
    if (action === 'advance' && s.screen === 'postcard') {
      this.stage.tour.advance()
      this.music.hint()
    }
    if (action === 'photo') this.snapshot()
    if (!s.panel && s.screen === 'play' && !j.complete) {
      if (action === 'undo' || action === 'reset') this.undo(action === 'reset')
      if (action === 'hint') this.hint()
    }
    this.changed()
  }
  orbit(dx: number, dy: number, factor: number) {
    this.stage.turn -= (dx / innerWidth) * 5.61
    this.stage.pitch = clamp(this.stage.pitch + (dy / innerHeight) * 2.7, 0.116, 1.31)
    this.stage.zoom = clamp(this.stage.zoom * factor, 0.731, 2.833)
    this.changed()
  }
  flyTo(p: XY) {
    this.stage.tour.flyTo((p.x / innerWidth) * 2 - 1, 1 - (p.y / innerHeight) * 2, this.stage.city.camera)
    this.music.hint()
    this.changed()
  }
  changed() {
    this.dirty = true
  }
  private draw(dt: number) {
    const { screen, reduce } = this.state
    const index = screen === 'cover' || screen === 'postcard' ? -1 : this.journey.position
    this.stage.draw(
      dt,
      index,
      this.journey.progress,
      screen === 'reward',
      reduce,
      this.instant,
      this.journey,
      this.aim,
      screen === 'postcard',
      this.album?.district ?? this.journey.district
    )
    this.instant = this.dirty = false
  }
  private snapshot() {
    this.draw(0)
    const image = document.createElement('a')
    image.download =
      'Einmal-Licht-an-Koeln-' + districts[this.album?.district ?? this.journey.district] + '.png'
    image.href = canvas.toDataURL('image/png')
    image.click()
    this.tell('savedPhoto')
  }
  private advanceIntro(dt: number, visible: boolean) {
    if (this.exit?.(dt)) this.exit = undefined
    const { panel, reduce } = this.state
    if (this.noticeFrame) {
      if (this.noticeFrame(dt)) return
      this.noticeFrame = undefined
      this.begin()
      return
    }
    const story = this.state.story
    if (story && panel === 'intro') {
      const page = story.page
      const caption = story.caption
      const fading = story.fading
      const frame = story.frame
      const seconds = story.seconds
      if (story.advance(dt, !!this.exit)) return this.finishStory(story)
      const open = this.exit ? 0 : this.music.speak(story)
      if (page !== story.page || caption !== story.caption || fading !== story.fading)
        this.hud.updateStory()
      if (!reduce) this.music.opening(frame, story.frame)
      if (!visible) return
      if (this.dirty || frame !== story.frame || seconds !== story.seconds) {
        this.stage.story(story.frame, this.hud.storyFrame(), story.seconds, {
          clock: story.ambient,
          speaker: story.line.speaker,
          open,
        })
        this.dirty = false
      }
      return
    }
  }
  private render = (now: number) => {
    requestAnimationFrame(this.render)
    if (this.blocked || document.hidden || this.playback.paused) {
      this.last = now
      return
    }
    // The flight simulation needs small steps. The film samples absolute
    // poses, so it can keep up with audio even on a slow rendering device.
    const dt = clamp((now - this.last) / 1000, 0, this.state.story || this.noticeFrame ? 0.25 : 0.066)
    this.last = now
    this.music.update()
    if (this.noticeFrame || this.state.story || this.exit) {
      this.advanceIntro(dt, true)
      if (this.noticeFrame || this.state.story) return
    }
    const { panel, reduce, screen } = this.state
    if (panel) {
      if (this.dirty) this.draw(0)
      return
    }
    if (this.reject > 0) {
      this.reject -= dt
      this.aim.wobble = reduce || this.reject <= 0 ? 0 : (Math.sin(this.reject * 58) * this.reject) / 0.41
    }
    if (this.notice > 0 && (this.notice -= dt) <= 0) {
      if (screen === 'play') {
        this.hud.refresh(this.journey)
        if (this.journey.guidance?.undo) this.indicate(false)
      }
      if (screen === 'postcard') this.hud.notice(this.hud.text('orbit'))
    }
    if (this.countdown > 0 && (this.countdown -= dt) <= 0) {
      this.show('reward')
      this.music.chime()
    }
    if (this.aim.flight && (this.aim.flight.time += dt) > 1.1) this.aim.flight = null
    if (this.dirty || !reduce) this.draw(dt)
  }
}

function graphicsHelp(lang: 0 | 1) {
  const section = (browser: string, key: Word) =>
    `<details name="graphics"><summary>${browser}</summary><p>${words[key][lang]}</p></details>`
  return `<details class="browser-help">
    <summary>${words.graphicsHelp[lang]}</summary>
    <p>${words.graphicsFirst[lang]}</p>
    ${section('iPhone, iPad &amp; Android', 'graphicsMobile')}
    ${section('Chrome, Edge &amp; Brave · Desktop', 'graphicsChromium')}
    ${section('Firefox · Desktop', 'graphicsFirefox')}
    ${section('Safari · Mac', 'graphicsSafari')}
    <p>${words.graphicsLast[lang]}</p>
  </details>`
}

try {
  new FlightGame()
} catch (error) {
  console.error(error)
  loading.hidden = false
  loading.className = 'fallback'
  loading.removeAttribute('role')
  loading.lang = initialLanguage(prefs?.language)
  const lang = loading.lang === 'de' ? 0 : 1
  // The constructor can fail after WebGL was already initialized.
  let graphicsUnavailable = true
  try {
    const gl = canvas.getContext('webgl2')
    graphicsUnavailable = !gl || gl.isContextLost()
  } catch {
    // Privacy controls can also reject context creation with an exception.
  }
  const message = graphicsUnavailable ? words.noGl : words.startupError
  loading.innerHTML = `<div class="graphics-help">
    <p role="alert">${message[lang]}</p>
    ${graphicsUnavailable ? graphicsHelp(lang) : ''}
    <button class="play">${words.reload[lang]}</button>
  </div>`
  loading.querySelector('button')!.onclick = () => location.reload()
}
