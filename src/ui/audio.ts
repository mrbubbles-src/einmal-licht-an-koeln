import type { MusicBox } from '../game/music.ts'
import type { Display, Hud } from './hud.ts'

// Some WebViews expose this API without supporting changes to the route.
type AudioSession = { type: string }

// Mute belongs to this tab, not to the player's flight logs. The mixer
// levels are stored separately and an explicit zero always stays silent.
export const muteKey = 'koeln.tab.muted'
export function initialSound() {
  try {
    return sessionStorage.getItem(muteKey) !== 'true'
  } catch {
    return true
  }
}

// Web Audio must resume inside the user gesture, before an asynchronous
// operation or a change of screen. Touches that drag a plane need not click.
export class Playback {
  private session?: { target: AudioSession; before: string }
  private interacted = false
  private backgroundTimer = 0
  private readonly mobile =
    typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse) and (hover: none)').matches
  private seen = !document.hidden
  onBackgroundFrame?: (seconds: number) => void
  private releaseTimer = 0
  private watch = 0
  private stalled = false
  private interrupted = false
  private cueTimer = 0
  private waiting = false
  private started = false
  private unavailable = false
  private away = false
  private timeout = 0
  private retry = false
  private readonly music: MusicBox
  private readonly state: Display
  private readonly hud: Hud

  constructor(music: MusicBox, state: Display, hud: Hud, store: () => void) {
    this.music = music
    this.state = state
    this.hud = hud
    music.balance(state.music / 100, state.effects / 100)
    music.onStateChange = () => {
      // The OS can interrupt the context *after* visibilitychange or focus.
      // Don't wait for another touch when this tab already had sound.
      if (document.hidden) return
      if (music.state === 'running') {
        this.interrupted = false
        this.stalled = false
      } else if (this.started && this.enabled && !this.interrupted && !this.stalled && music.needsGesture) {
        // A quick return can beat the pending suspend. Resume the same
        // graph once per interruption even if its clock is being checked.
        this.interrupted = true
        this.sync(true)
      }
      this.checkStart()
      // Permission may arrive between animation frames. Use the existing
      // score clock so there's only one downbeat.
      music.update()
    }
    const unlock = (event: Event) => {
      if (!event.isTrusted) return
      if (event.type === 'pointerdown' && (event as PointerEvent).pointerType !== 'mouse') return
      if (
        event instanceof KeyboardEvent &&
        (event.repeat || event.ctrlKey || event.metaKey || event.altKey)
      )
        return
      const first = !this.interacted
      this.interacted = true
      if (!state.sound) return
      if (event instanceof KeyboardEvent && state.shortcuts && event.key.toLowerCase() === 'm') {
        // M is an explicit mute, even while the autoplay cue is visible.
        this.hideCue()
        return
      }
      if (event.target instanceof Element && event.target.closest('[data-action="sound"]')) {
        // A quick tap can arrive before the delayed cue is drawn.
        if (state.panel === 'intro' && this.waitingForInput) this.waiting = true
        return
      }
      if (this.stalled && this.enabled) {
        this.stalled = false
        if (music.state === 'running') music.retry()
        this.sync(true)
      } else if (first || music.needsGesture) this.sync(true)
    }
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
      addEventListener(type, unlock, { capture: true, passive: true })
    }
    const back = () => {
      this.away = false
      if (!document.hidden) this.seen = true
      if (!this.watch && !document.hidden) this.sync(true)
    }
    const leave = () => {
      this.away = true
      this.sync()
    }
    addEventListener('focus', back)
    addEventListener('pageshow', back)
    addEventListener('pagehide', leave)
    document.addEventListener('freeze', leave)
    document.addEventListener('resume', back)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.clear()
        this.sync()
      } else back()
    })
    hud.popup.addEventListener('input', (event) => {
      const control = event.target as HTMLInputElement
      const { name } = control
      if (name !== 'music' && name !== 'effects') return
      state[name] = control.valueAsNumber
      const out = control.parentElement?.querySelector('output')
      if (out) out.value = control.value + '%'
      music.balance(state.music / 100, state.effects / 100)
      this.clear()
      this.sync(true)
      hud.changeAudio()
      store()
    })
    hud.popup.addEventListener('change', (event) => {
      const channel = (event.target as HTMLInputElement).name
      if (state.sound && (channel === 'music' || channel === 'effects')) music.preview(channel)
    })
  }
  private route(take: boolean) {
    // Request media volume on activation or permitted playback, never on a background
    // load. Restore the previous route on mute or when leaving the game.
    try {
      if (take && !this.session) {
        const target = (navigator as Navigator & { audioSession?: AudioSession }).audioSession
        if (!target) return
        const before = target.type
        target.type = 'playback'
        this.session = { target, before }
      } else if (!take && this.session) {
        const { target, before } = this.session
        this.session = undefined
        if (target.type === 'playback') target.type = before
      }
    } catch {
      /* Ordinary Web Audio remains available without Audio Session. */
    }
  }
  private hideCue() {
    clearTimeout(this.cueTimer)
    this.cueTimer = 0
    if (this.waiting) this.hud.audioCue(false)
    this.waiting = false
  }

  private get waitingForInput() {
    // WebKit can report an interrupted device before the very first tap.
    // Let automatic recovery finish before offering a gesture again.
    const { state } = this.music
    return (
      !!state &&
      state !== 'closed' &&
      (this.stalled || state !== 'running') &&
      (this.state.music > 0 || (this.state.panel === 'intro' && this.state.effects > 0))
    )
  }

  private checkStart() {
    if (this.music.state === 'running' && this.enabled) {
      const firstStart = !this.started
      this.started = true
      if (firstStart && !this.watch) this.verifyClock(2)
      // An allowed autoplay is already audible. On supported phones, give
      // it the same media volume route as playback started by a gesture.
      this.route(true)
    }
    if (!this.waitingForInput) this.hideCue()
    else if (this.waiting) this.hud.audioCue(true)
    else if (!this.cueTimer) {
      // A context can be suspended very briefly while the device starts.
      this.cueTimer = window.setTimeout(() => {
        if (this.waitingForInput) {
          this.waiting = true
          this.hud.audioCue(true)
        }
      }, 720)
    }
  }

  private get backgroundAllowed() {
    return this.seen && !this.mobile && !this.away && !this.unavailable
  }
  private get enabled() {
    const { sound, music, effects } = this.state
    if (document.hidden && (!this.started || !this.backgroundAllowed)) return false
    return sound && (music > 0 || effects > 0) && !this.away && !this.unavailable
  }
  sync(request = false) {
    const { panel, story } = this.state
    const enabled = this.enabled
    clearTimeout(this.releaseTimer)
    if (enabled && (this.interacted || this.started) && window.AudioContext) this.route(true)
    this.music.pause(panel === 'intro' ? !!story?.paused : !!panel && panel !== 'mixer')
    const background = document.hidden && this.backgroundAllowed
    clearInterval(this.backgroundTimer)
    if (!background || !enabled) this.music.play(enabled)
    if (background && ((enabled && this.state.music) || story || this.state.screen === 'cover')) {
      // Desktop browsers may batch timers. Keep dialogue on the film
      // timeline without drawing hidden WebGL frames or replaying a freeze.
      let last = performance.now()
      const fill = () => {
        if (enabled && this.state.music) this.music.update(1.4)
      }
      fill()
      this.backgroundTimer = window.setInterval(() => {
        if (!document.hidden || !this.backgroundAllowed) return
        const now = performance.now()
        const dt = Math.min(1.5, (now - last) / 1000)
        last = now
        fill()
        if (!enabled || this.music.state === 'running') this.onBackgroundFrame?.(dt)
      }, story ? 100 : 500)
    }
    if (!enabled && this.session) {
      // Changing the iOS audio route before the gain has faded can cut
      // through a note. Cancel the release if playback resumes meanwhile.
      this.releaseTimer = window.setTimeout(() => this.route(false), 200)
    }
    if (!enabled || background) {
      clearTimeout(this.watch)
      this.watch = 0
      this.stalled = false
      this.interrupted = false
    }
    if (document.hidden) return
    this.checkStart()
    if (enabled && !this.watch && request && (this.interacted || this.started))
      this.verifyClock(2)
  }
  // Focus, resume and visibility often arrive together. One bounded check
  // covers them all, including a "running" context with a frozen clock.
  private verifyClock(attempts: number) {
    const clock = this.music.clock()
    if (!clock) return
    this.watch = window.setTimeout(() => {
      this.watch = 0
      if (!this.enabled) return
      if (clock()) {
        this.interrupted = false
        this.stalled = false
        this.checkStart()
        return
      }
      if (!attempts) {
        this.stalled = true
        this.checkStart()
        return
      }
      if (attempts === 2) {
        this.interrupted = true
        this.music.reconnect()
      } else {
        this.music.retry()
        this.sync()
      }
      this.verifyClock(attempts - 1)
    }, 500)
  }
  toggle() {
    if (this.waiting && this.state.panel === 'intro') {
      if (this.stalled && this.music.state === 'running') this.music.retry()
      // Tapping the speaker in the waiting state is an activation too.
      this.sync(true)
      return
    }
    this.state.sound = !this.state.sound
    try {
      if (this.state.sound) sessionStorage.removeItem(muteKey)
      else sessionStorage.setItem(muteKey, 'true')
    } catch {
      // The switch still works if browser storage is disabled.
    }
    this.clear()
    this.hud.changeAudio()
    this.sync(true)
  }
  block(value: boolean) {
    this.unavailable = value
    this.sync(!value)
  }
  clear() {
    clearTimeout(this.timeout)
    this.hud.testStatus()
  }
  test() {
    this.clear()
    const { sound, music, effects } = this.state
    if (!sound) return this.hud.testStatus('audioMuted')
    if (!music && !effects) return this.hud.testStatus('audioZero')
    if (!window.AudioContext) return this.hud.testStatus('audioUnavailable')
    if (this.retry) this.music.retry()
    this.sync(true)
    this.hud.testStatus('audioPlaying')
    const measure = (tries: number) => {
      const advanced = this.music.probe()
      if (!advanced && tries) {
        this.timeout = window.setTimeout(() => measure(tries - 1), 75)
        return
      }
      this.timeout = window.setTimeout(
        () => {
          this.retry = !advanced?.()
          this.hud.testStatus(this.retry ? 'audioBlocked' : 'audioNotice')
        },
        advanced ? 800 : 0
      )
    }
    measure(8)
  }
}
