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

// A phone can report a fine pointer or hover with a connected mouse.
// iPadOS can also request desktop sites and identify itself as a Mac.
export function mobilePlayback(device: Navigator, touchOnly: boolean) {
  const hints = (device as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData
  return touchOnly || hints?.mobile === true ||
    /iPhone|iPad|iPod|Android|Mobile\//i.test(device.userAgent) ||
    (device.platform === 'MacIntel' && device.maxTouchPoints > 1)
}

// Web Audio must resume inside the user gesture, before an asynchronous
// operation or a change of screen. Touches that drag a plane need not click.
export class Playback {
  private session?: { target: AudioSession; before: string }
  private interacted = false
  private backgroundTimer = 0
  private readonly mobile = mobilePlayback(
    navigator,
    typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse) and (hover: none)').matches
  )
  private blurred = false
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
  private stopMeter?: () => void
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
      if (this.paused || document.hidden) return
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
      // Embedded browsers sometimes omit focus on return. A trusted
      // gesture in the visible game also proves that it is active again.
      const returned = this.blurred && !document.hidden
      if (returned) this.blurred = false
      const first = returned || !this.interacted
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
        music.retry()
        this.sync(true)
      } else if (first || music.needsGesture) this.sync(true)
    }
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
      addEventListener(type, unlock, { capture: true, passive: true })
    }
    const back = () => {
      this.away = false
      this.blurred = false
      if (!document.hidden) this.seen = true
      if (!document.hidden && (!this.watch || music.needsGesture)) this.sync(true)
    }
    const leave = () => {
      this.away = true
      this.sync()
    }
    if (this.mobile) {
      addEventListener('blur', () => {
        this.blurred = true
        this.clear()
        this.sync()
      })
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

  get waitingForInput() {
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

  get paused() {
    return this.away || this.unavailable || (this.mobile && (this.blurred || document.hidden))
  }
  private get backgroundAllowed() {
    return this.seen && !this.mobile && !this.away && !this.unavailable
  }
  private get enabled() {
    const { sound, music, effects } = this.state
    if (document.hidden && (!this.started || !this.backgroundAllowed)) return false
    return sound && (music > 0 || effects > 0) && !this.paused
  }
  sync(request = false) {
    const { panel, story } = this.state
    const enabled = this.enabled
    const leavingMobile = this.mobile && this.paused
    if (enabled) {
      clearTimeout(this.releaseTimer)
      this.releaseTimer = 0
    }
    if (enabled && (this.interacted || this.started) && window.AudioContext) this.route(true)
    this.music.pause(panel === 'intro' ? !!story?.paused : !!panel && panel !== 'mixer')
    const background = document.hidden && this.backgroundAllowed
    clearInterval(this.backgroundTimer)
    if (!background || !enabled) this.music.play(enabled, leavingMobile)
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
    if (!enabled && this.session && !this.releaseTimer) {
      // Changing the iOS audio route before the gain has faded can cut
      // through a note. Cancel the release if playback resumes meanwhile.
      this.releaseTimer = window.setTimeout(() => {
        this.releaseTimer = 0
        this.route(false)
      }, leavingMobile ? 80 : 200)
    }
    if (!enabled || background) {
      clearTimeout(this.watch)
      this.watch = 0
      this.stalled = false
      this.interrupted = false
    }
    if (this.paused || document.hidden) return
    this.checkStart()
    if (enabled && !this.watch && request && (this.interacted || this.started))
      this.verifyClock(2)
  }
  // Focus, resume and visibility often arrive together. One bounded check
  // covers them all, including a "running" context with a frozen clock.
  private verifyClock(attempts: number, delay = 500) {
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
      // iOS can return focus well before the audio device. Replacing a
      // previously working suspended context would lose its activation.
      if (this.started && this.music.needsGesture && this.music.state !== 'closed' && delay < 2000) {
        this.interrupted = true
        this.music.reconnect()
        this.verifyClock(0, delay * 2)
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
    }, delay)
  }
  toggle() {
    if (this.waiting && this.state.panel === 'intro') {
      if (this.stalled) {
        this.stalled = false
        this.music.retry()
      }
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
    this.stopMeter?.()
    this.stopMeter = undefined
    this.hud.testStatus()
  }
  test() {
    this.clear()
    const { sound, music, effects } = this.state
    if (!sound) return this.hud.testStatus('audioMuted')
    if (!music && !effects) return this.hud.testStatus('audioZero')
    if (!window.AudioContext) return this.hud.testStatus('audioUnavailable')
    // WebViews may reject a context created before the first gesture.
    // Rebuild it on the test tap itself, while activation is still valid.
    if (this.retry || this.stalled || this.music.needsGesture) {
      clearTimeout(this.watch)
      this.watch = 0
      this.stalled = false
      this.music.retry()
    }
    this.sync(true)
    this.hud.testStatus('audioPlaying')
    const measure = (tries: number) => {
      const probe = this.music.probe()
      if (!probe) {
        if (tries) this.timeout = window.setTimeout(() => measure(tries - 1), 75)
        else {
          this.retry = true
          this.hud.testStatus('audioBlocked')
        }
        return
      }
      this.stopMeter = probe.meter?.disconnect
      let signal: boolean | undefined
      const sample = (remaining: number) => {
        if (!signal) signal = probe.meter?.signal()
        if (remaining) {
          this.timeout = window.setTimeout(() => sample(remaining - 1), 100)
          return
        }
        this.stopMeter?.()
        this.stopMeter = undefined
        const advanced = probe.advanced()
        this.retry = !advanced || signal === false
        if (!advanced) this.hud.testStatus('audioBlocked')
        else if (signal === undefined) this.hud.testStatus('audioClock')
        else this.hud.testStatus(signal ? 'audioNotice' : 'audioSilent')
      }
      this.timeout = window.setTimeout(() => sample(7), 100)
    }
    measure(8)
  }
}
