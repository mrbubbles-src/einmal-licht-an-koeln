import { icon } from './icons.ts'
import type { Story } from '../game/story.ts'
import { words, type Word } from './words.ts'

type Locale = 0 | 1

export function storyPage(lang: Locale, story: Story) {
  const w = (key: Word) => words[key][lang]
  const languages = ['de', 'en']
    .map((code, i) => {
      const name = i === 0 ? 'Deutsch' : 'English'
      const short = code.toUpperCase()
      return `<button lang="${code}" data-action="lang-${code}" aria-pressed="${lang === i}" aria-label="${short} · ${name}" data-tip="${name} · ${words.voices[i]}">${short}</button>`
    })
    .join('')
  return `<article class="cinema">
    <h2 tabindex="-1" class="sr-only" id="panel-heading">${w('introName')}</h2>
    <div class="cinema-top">
      <button class="round" data-action="sound"></button>
      <div class="control story-languages" role="group" aria-label="${w('voices')}">${languages}</div>
      <button class="round play-story" data-action="story-pause" aria-keyshortcuts="Space"></button>
      <button class="control skip" data-action="story-skip" aria-keyshortcuts="Escape">${w(story.firstFlight ? 'introSkip' : 'introClose')} ${icon(story.firstFlight ? 'skip' : 'close')}</button>
    </div>
    <div class="speech">
      <div id="story-text" class="subtitles" aria-live="polite" aria-atomic="true"></div>
    </div>
    <div class="story-view" aria-hidden="true"></div>
  </article>`
}
export function paintStory(root: HTMLElement, lang: Locale, story: Story) {
  const el = root.querySelector<HTMLElement>('.cinema')!
  const line = story.line
  if (el.dataset.page !== String(story.page)) {
    el.dataset.page = String(story.page)
    el.dataset.speaker = line.speaker
    const caption = el.querySelector<HTMLElement>('.subtitles')!
    const name = document.createElement('span')
    name.textContent = line.speaker === 'mia' ? 'Mia' : lang === 0 ? 'Oma' : 'Gran'
    const text = document.createElement('p')
    text.textContent = line.words[lang]
    caption.replaceChildren(name, text)
  }
  el.dataset.reading = String(story.caption)
  el.dataset.fading = String(story.fading)
  if (el.dataset.paused !== String(story.paused)) {
    el.dataset.paused = String(story.paused)
    const play = el.querySelector<HTMLButtonElement>('.play-story')!
    const label = words[story.paused ? 'introPlay' : 'introPause'][lang]
    play.setAttribute('aria-label', label)
    play.dataset.tip = label
    play.innerHTML = icon(story.paused ? 'play' : 'pause')
  }
}

// The game and the native dialog occupy different compositing layers. Fade
// both to the same night sky, then change the scene while it is fully hidden.
// Using the game clock keeps a hidden tab or a lost WebGL context safe.
export function storyExit(skipped: boolean, switchScene: () => void) {
  const stage = document.getElementById('stage')!
  const duration = skipped ? 0.175 : 0.59
  let elapsed = 0,
    revealing = false
  stage.dataset.dissolve = 'out'
  return (dt: number) => {
    elapsed += dt
    if (elapsed >= duration && !revealing) {
      elapsed = 0
      revealing = true
      stage.dataset.dissolve = 'in'
      switchScene()
    }
    const progress = Math.min(1, elapsed / duration)
    const amount = (1 - Math.cos(progress * Math.PI)) / 2
    stage.style.setProperty('--reveal', String(revealing ? amount : 1 - amount))
    if (revealing && progress === 1) {
      stage.style.removeProperty('--reveal')
      delete stage.dataset.dissolve
      return true
    }
    return false
  }
}
