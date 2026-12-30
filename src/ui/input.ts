import type { Journey } from '../game/session.ts'
import type { Aim } from '../art/pattern.ts'
import type { Display } from './hud.ts'
import type { Layout, XY } from './layout.ts'

interface Controls {
  state: Display
  journey: Journey
  layout: Layout
  aim: Aim
  move: (to: number, dragged?: boolean) => void
  action: (action: string) => void
  orbit: (dx: number, dy: number, factor: number) => void
  flyTo: (point: XY) => void
  changed: () => void
}
const distance = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y)
export function connect(root: HTMLElement, game: Controls) {
  let drag: { id: number; start: XY; pin: number } | null = null
  const touches = new Map<number, XY>()
  let tap: XY | null = null
  function pinpoint(p: XY, soft = false) {
    const { pins, r } = game.layout
    let best = -1,
      d = Math.max(22, r * (soft ? 1.983 : 1.524))
    pins.forEach((v, i) => {
      const gap = distance(v, p)
      if (gap < d) {
        best = i
        d = gap
      }
    })
    return best
  }
  function hover(index: number, cursor: XY | null = null) {
    if (game.aim.over === index && game.aim.cursor === cursor) return
    game.aim.cursor = cursor
    game.aim.over = index
    game.changed()
  }
  function reset() {
    drag = null
    touches.clear()
    tap = null
    // On pointercancel the last hover may already be empty. Reduced
    // motion still needs a frame to bring the plane back to its button.
    if (game.aim.tug) {
      game.aim.tug = null
      game.changed()
    }
    hover(-1)
  }
  const enabled = () => !game.state.panel && game.state.screen === 'play' && !game.journey.complete
  const isControl = (e: Event) => (e.target as HTMLElement).closest('[data-action],dialog')
  root.addEventListener('pointerdown', (e) => {
    if (isControl(e) || e.button !== 0) return
    const p = { x: e.clientX, y: e.clientY }
    if (!game.state.panel && game.state.screen === 'postcard') {
      touches.set(e.pointerId, p)
      tap = touches.size === 1 ? p : null
      root.setPointerCapture(e.pointerId)
    } else if (enabled() && e.isPrimary) {
      const pin = pinpoint(p)
      const current = game.journey.current.pin
      const { pins, r } = game.layout
      if (pin < 0 && distance(p, pins[current]) > 2.66 * r) return
      e.preventDefault()
      drag = { id: e.pointerId, start: p, pin: pin < 0 ? current : pin }
      root.setPointerCapture(e.pointerId)
    }
  })
  root.addEventListener('pointermove', (e) => {
    const p = { x: e.clientX, y: e.clientY }
    if (touches.has(e.pointerId)) {
      if (tap && distance(tap, p) > 5) tap = null
      const prev = touches.get(e.pointerId)!
      touches.set(e.pointerId, p)
      const other = [...touches].find(([id]) => id !== e.pointerId)
      if (other) game.orbit(0, 0, distance(other[1], p) / Math.max(1, distance(other[1], prev)))
      else game.orbit(p.x - prev.x, p.y - prev.y, 1)
      return
    }
    if (!enabled() || !e.isPrimary) return
    if (drag?.id === e.pointerId && drag.pin === game.journey.current.pin && distance(p, drag.start) > 5) {
      game.aim.tug = p
      hover(pinpoint(p, true))
      game.changed()
    } else if (e.pointerType !== 'touch') {
      hover(isControl(e) ? -1 : pinpoint(p), p)
    }
  })
  root.addEventListener('pointerup', (e) => {
    if (tap && touches.has(e.pointerId) && !game.state.panel) {
      game.flyTo(tap)
      tap = null
    }
    touches.delete(e.pointerId)
    if (drag?.id !== e.pointerId) return
    const p = { x: e.clientX, y: e.clientY }
    const dragged = Boolean(game.aim.tug)
    const to = dragged ? pinpoint(p, true) : distance(drag.start, p) < 15 ? drag.pin : pinpoint(p)
    reset()
    if (enabled() && to >= 0 && to !== game.journey.current.pin) game.move(to, dragged)
    if (
      enabled() &&
      e.pointerType !== 'touch' &&
      p.x >= 0 &&
      p.x < innerWidth &&
      p.y >= 0 &&
      p.y < innerHeight
    )
      hover(pinpoint(p), p)
    game.changed()
  })
  root.addEventListener('pointercancel', reset)
  root.addEventListener('pointerleave', () => {
    if (!drag) hover(-1)
  })
  root.addEventListener('focusin', (event) => {
    const pin = (event.target as HTMLElement).dataset.pin
    if (pin != null) hover(Number(pin))
  })
  root.addEventListener('focusout', () => hover(-1))
  root.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!button || button.disabled) return
    const { action, pin } = button.dataset
    if (action) {
      reset()
      game.action(action)
    } else if (pin != null && event.detail === 0 && enabled()) game.move(Number(pin))
  })
  root.addEventListener(
    'wheel',
    (e) => {
      if (game.state.screen === 'postcard' && !game.state.panel) {
        e.preventDefault()
        game.orbit(0, 0, Math.exp(-e.deltaY * 0.00176))
      }
    },
    { passive: false }
  )
  addEventListener('blur', reset)
  addEventListener('resize', reset)
  addEventListener('keydown', (e) => {
    // Prevent a repeated key from carrying over to the next scene.
    if (root.closest('[data-dissolve]')) {
      if (!e.metaKey && !e.altKey && !e.ctrlKey) e.preventDefault()
      return
    }
    if (e.isTrusted && !document.documentElement.dataset.keyboard)
      document.documentElement.dataset.keyboard = 'true'
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    const key = e.key.toLowerCase()
    const screen = game.state.screen
    if (!game.state.shortcuts && ['h', 'z', 'm'].includes(key)) return
    const trigger = (action: string) => {
      e.preventDefault()
      if (!e.repeat) {
        reset()
        game.action(action)
      }
    }
    // Sound is safe to try in Settings. Flight actions stay on the board.
    if (key === 'm') return trigger('sound')
    if (game.state.panel) {
      const action = (e.target as HTMLElement)?.dataset?.action
      if (game.state.panel === 'intro') {
        // Enter and Space keep normal button activation after tabbing.
        if (action && (key === 'enter' || key === ' ')) {
          if (e.repeat) e.preventDefault()
          return
        }
        if (key === 'escape') trigger('story-skip')
        else if (key === ' ') trigger('story-pause')
        return
      }
      if (
        game.state.panel === 'guide' &&
        action?.startsWith('guide-') &&
        ['ArrowRight', 'ArrowLeft'].includes(e.key)
      ) {
        e.preventDefault()
        const pages = ['guide-controls', 'guide-rules', 'guide-about']
        game.action(pages[(pages.indexOf(action) + (e.key === 'ArrowRight' ? 1 : 2)) % pages.length])
      } else if (game.state.panel === 'album' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        const nav = root.querySelector<HTMLButtonElement>(
          e.key === 'ArrowLeft' ? '.page-before' : '.page-after'
        )
        if (nav && !nav.disabled) {
          e.preventDefault()
          nav.click()
        }
      }
      // A second native Escape without intervening activation can close
      // <dialog> unconditionally. Pop exactly one in-game page per press.
      if (e.key === 'Escape') {
        e.preventDefault()
        if (!e.repeat) game.action('close')
      }
      return
    }
    const confirm = key === 'enter' || key === ' '
    const btn = e.target instanceof Element ? e.target.closest('button') : null
    if (confirm && btn?.dataset.pin != null && enabled()) {
      e.preventDefault()
      if (!e.repeat && btn.classList.contains('open')) game.move(Number(btn.dataset.pin))
      return
    }
    if (confirm && btn) return
    if (key === 'escape') {
      if (screen === 'postcard') trigger('closeView')
      else if (screen !== 'cover') trigger('pause')
    } else if (key === '?') trigger('help')
    else if (screen === 'postcard') {
      if (key === ' ') trigger('advance')
      else if (key.startsWith('arrow') || ['+', '-', '='].includes(key)) {
        e.preventDefault()
        game.orbit(
          key === 'arrowleft' ? -24 : key === 'arrowright' ? 24 : 0,
          key === 'arrowup' ? 15 : key === 'arrowdown' ? -15 : 0,
          key === '+' || key === '=' ? 1.116 : key === '-' ? 0.9 : 1
        )
      }
    } else if (confirm && screen === 'cover') trigger('start')
    else if (confirm && screen === 'reward') {
      const primary = root.querySelector<HTMLButtonElement>('.reward-actions .play')
      if (primary?.dataset.action) trigger(primary.dataset.action)
    } else if (enabled()) {
      if (key === 'z' || key === 'backspace') trigger('undo')
      else if (key === 'h') trigger('hint')
      else if (key.startsWith('arrow')) {
        e.preventDefault()
        const { pins } = game.layout
        const src = pins[game.journey.current.pin]
        const dx = key === 'arrowleft' ? -1 : key === 'arrowright' ? 1 : 0
        const dy = key === 'arrowup' ? -1 : key === 'arrowdown' ? 1 : 0
        const cost = (pin: number) => {
          const dest = pins[pin]
          return ((dest.x - src.x) * dx + (dest.y - src.y) * dy) / distance(dest, src)
        }
        const ranked = game.journey.options.sort((a, b) => cost(b.to) - cost(a.to))
        const inFront = ranked.filter((option) => cost(option.to) > 0.02)
        const pool = inFront.length ? inFront : ranked
        const current = pool.findIndex((o) => o.to === Number(btn?.dataset.pin))
        const next = pool[(current + 1) % pool.length]
        if (next) {
          hover(next.to)
          root
            .querySelector<HTMLButtonElement>('[data-pin="' + next.to + '"]')
            ?.focus({ preventScroll: true })
        }
      } else if (confirm && !e.repeat) {
        e.preventDefault()
        const pin = game.aim.over >= 0 ? game.aim.over : game.journey.options[0]?.to
        if (pin != null) game.move(pin)
      }
    }
  })
}
