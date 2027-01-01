import type { Display, Hud } from './hud.ts'
import './overture.css'

// The music is already trying to play. Hold the first picture and its voice
// until the listener has had a few visible seconds to hear it or tap once.
export function soundNotice(hud: Hud, state: Display, mute: () => void, pending: () => boolean) {
  const view = document.createElement('button')
  view.type = 'button'
  view.className = 'overture'
  view.innerHTML = `
    <strong>${hud.text(state.effects ? 'withAudio' : 'withMusic')}</strong>
    <span class="listen">${hud.text('listenHint')}</span>
    <span class="sr-only">${hud.text('skipNotice')}</span>`
  view.prepend(document.getElementById('sound-art')!)
  view.dataset.calm = String(state.reduce)
  hud.root.inert = true
  hud.root.after(view)
  view.focus({ preventScroll: true })
  const hint = view.querySelector<HTMLElement>('.listen')!
  const seconds = 4
  let left = seconds
  const fade = state.reduce ? 0 : 0.32
  const dismiss = () => {
    left = Math.min(left, fade)
  }
  const key = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || event.isComposing) return
    if (state.shortcuts && event.key.toLowerCase() === 'm') mute()
    else if (!['Enter', ' ', 'Escape'].includes(event.key)) return
    event.preventDefault()
    dismiss()
  }
  view.addEventListener('click', dismiss)
  addEventListener('keydown', key)
  return (dt: number) => {
    left -= dt
    if (left > 0) {
      const waiting = pending()
      if (hint.classList.contains('waiting') !== waiting) {
        hint.classList.toggle('waiting', waiting)
        hint.textContent = hud.text(waiting ? 'tapForAudio' : 'listenHint')
      }
      if (!state.reduce) view.style.setProperty('--remaining', String(left / seconds))
      if (left < fade) view.style.opacity = String(left / fade)
      return true
    }
    removeEventListener('keydown', key)
    view.remove()
    hud.root.inert = false
    return false
  }
}
