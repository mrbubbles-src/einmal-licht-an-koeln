import { levels, masterLevels } from '../game/levels.ts'
import { expertAvailable, pack, unpack, maxBackupBytes, type Save } from '../game/session.ts'
import { icon } from './icons.ts'
import { words, type Word } from './words.ts'

function download(save: Save) {
  const blob = new Blob([pack(save)], { type: 'application/json' })
  const link = document.createElement('a')
  link.download = (save.master ? 'Koeln-Meisterflug-' : 'Koeln-Flugbuch-') + save.solved + '.json'
  link.href = URL.createObjectURL(blob)
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

export function backup(
  dialog: HTMLDialogElement,
  current: Save,
  saved: boolean,
  lang: 0 | 1,
  restore: (file: Save) => void,
  savedBook: (master: boolean) => Save
) {
  const w = (id: Word) => words[id][lang]
  const progress = (s: Save) => {
    const level = (s.master ? masterLevels : levels)[s.index]
    const mode = w(s.master ? 'master' : 'classic')
    const solved = `${s.solved}/${levels.length}\u00a0${w('tally')}`
    const stitches = `${s.route.length}/${level.pattern.edges.length}\u00a0${w('stitches')}`
    return `${mode} · ${solved}\n${level.name[lang]} · ${stitches}`
  }
  let exporting = current
  const other = savedBook(!current.master)
  const switchable =
    other.solved || other.route.length || other.hints || other.undone || Object.keys(other.records).length
  const modes = `<div class="guide-pages" role="group" aria-label="${w('saveMode')}">
    <button data-log="classic" aria-pressed="${!current.master}">${w('classic')}</button>
    <button data-log="master" aria-pressed="${!!current.master}">${w('master')}</button>
  </div>`
  dialog.innerHTML = `<div class="pane backup">
    <button data-action="close" class="round x" aria-label="${w('close')}">${icon('close')}</button>
    <h2 id="panel-heading">${w('backup')}</h2>
    ${switchable ? modes : ''}
    <div class="stop" id="local-book" aria-live="polite">${progress(current)}</div>
    <p class="origin" id="import-book">${w(saved ? 'backupInfo' : 'unsaved')}</p>
    <button class="control" data-export>${icon('download')}${w('export')}</button>
    <button class="control" data-pick>${icon('upload')}${w('loadFile')}</button>
    <input type="file" hidden accept="application/json,.json">
    <p role="status" hidden></p>
    <div class="pane-actions" hidden>
      <button class="control" data-action="close">${w('cancel')}</button>
      <button class="play" data-load aria-describedby="local-book import-book">${icon('check')}${w('loadSave')}</button>
    </div>
  </div>`
  const file = dialog.querySelector<HTMLInputElement>('input')!
  const pick = dialog.querySelector<HTMLButtonElement>('[data-pick]')!
  const apply = dialog.querySelector<HTMLButtonElement>('[data-load]')!
  const message = dialog.querySelector<HTMLElement>('[role=status]')!
  const actions = dialog.querySelector<HTMLElement>('.pane-actions')!
  const save = dialog.querySelector<HTMLButtonElement>('[data-export]')!
  const modesGroup = dialog.querySelector<HTMLElement>('.guide-pages')
  for (const button of dialog.querySelectorAll<HTMLButtonElement>('[data-log]')) {
    button.onclick = () => {
      const master = button.dataset.log === 'master'
      exporting = master === !!current.master ? current : other
      dialog.querySelector<HTMLElement>('.stop')!.textContent = progress(exporting)
      for (const option of dialog.querySelectorAll('[data-log]'))
        option.setAttribute('aria-pressed', String(option === button))
    }
  }
  save.onclick = () => download(exporting)
  pick.onclick = () => file.click()
  file.onchange = async () => {
    const blob = file.files?.[0]
    if (!blob) return
    file.value = ''
    pick.disabled = true
    actions.hidden = message.hidden = true
    apply.onclick = null
    let restored: Save | null = null
    try {
      if (blob.size <= maxBackupBytes) restored = unpack(await blob.text())
    } catch {
      // A file can become unavailable between choosing and reading it.
    }
    if (!dialog.open || !file.isConnected) return
    message.hidden = pick.disabled = false
    const verified = restored
    if (
      verified?.master &&
      !expertAvailable(savedBook(false), verified) &&
      !expertAvailable(null, savedBook(true))
    ) {
      message.textContent = w('unlockRule')
    } else if (verified) {
      save.hidden = pick.hidden = true
      if (modesGroup) modesGroup.hidden = true
      dialog.querySelector('.origin')!.classList.add('compare')
      dialog.querySelector<HTMLElement>('.stop')!.textContent =
        w('here') + ' · ' + progress(savedBook(!!verified.master))
      dialog.querySelector<HTMLElement>('.origin')!.textContent = w('file') + ' · ' + progress(verified)
      message.textContent = w('merge')
      actions.hidden = false
      apply.onclick = () => restore(verified)
      actions.querySelector('button')!.focus({ preventScroll: true })
    } else message.textContent = w('invalid')
    dialog.scrollTop = dialog.scrollHeight
  }
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  ;(modesGroup?.querySelector<HTMLButtonElement>('[aria-pressed=true]') ?? save).focus({
    preventScroll: true,
  })
}
