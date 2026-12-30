/** One bubble shared by the game and the native dialog's top layer. */
export function tooltips(root: HTMLElement) {
  const bubble = document.createElement('div')
  bubble.id = 'flight-tip'
  bubble.setAttribute('role', 'tooltip')
  const label = document.createElement('span')
  bubble.append(label)
  let current: HTMLElement | null = null
  let pending = 0
  let keyboard = false
  let visible = false
  const stop = () => {
    clearTimeout(pending)
    if (current?.getAttribute('aria-describedby') === bubble.id) current.removeAttribute('aria-describedby')
    bubble.remove()
    current = null
    visible = false
  }
  function show(el: HTMLElement) {
    if (!el.isConnected || !el.dataset.tip || !el.getClientRects().length) return stop()
    label.textContent = el.dataset.tip
    ;(el.closest('dialog') ?? root).append(bubble)
    el.setAttribute('aria-describedby', bubble.id)
    const b = el.getBoundingClientRect()
    const mid = b.left + b.width / 2
    const width = bubble.offsetWidth,
      height = bubble.offsetHeight
    const x = Math.max(8, Math.min(innerWidth - width - 8, mid - width / 2))
    const above = b.top >= height + 8 && (b.bottom > innerHeight / 2 || b.bottom + height + 8 > innerHeight)
    bubble.style.left = x + 'px'
    bubble.style.top = (above ? b.top - height : b.bottom) + 'px'
    bubble.style.setProperty('--tip-x', Math.max(14, Math.min(width - 14, mid - x)) + 'px')
    bubble.classList.toggle('above', above)
    visible = true
  }
  function trigger(e: Event) {
    return e.target instanceof Element ? e.target.closest<HTMLElement>('[data-tip]') : null
  }
  const offer = (el: HTMLElement, focus: boolean) => {
    if (current === el && visible) return
    stop()
    current = el
    if (focus) show(el)
    else pending = window.setTimeout(() => show(el), 385)
  }
  root.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch' || e.buttons) return
    const el = trigger(e)
    if (el && current !== el) offer(el, false)
  })
  root.addEventListener('pointerout', (e) => {
    if (!current || keyboard) return
    const other = e.relatedTarget
    if (other instanceof Node && (current.contains(other) || bubble.contains(other))) return
    stop()
  })
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch' && keyboard && (e.movementX || e.movementY)) {
      keyboard = false
      if (current && !current.matches(':hover') && !bubble.matches(':hover')) stop()
    }
  })
  root.addEventListener('focusin', (e) => {
    const el = trigger(e)
    if (el && keyboard && el.matches(':focus-visible')) offer(el, true)
  })
  root.addEventListener('focusout', stop)
  addEventListener(
    'pointerdown',
    () => {
      keyboard = false
      stop()
    },
    true
  )
  addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && visible) {
        e.preventDefault()
        e.stopImmediatePropagation()
        stop()
        return
      }
      if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) {
        keyboard = e.key === 'Tab' || e.key.startsWith('Arrow')
        stop()
      }
    },
    true
  )
  for (const name of ['scroll', 'resize', 'blur']) addEventListener(name, stop, true)
  return stop
}
