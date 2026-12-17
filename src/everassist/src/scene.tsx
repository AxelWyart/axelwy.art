import { createRoot } from 'react-dom/client'
import { EverAssist, frames, type Frame, type Playback } from './EverAssist'

function mount(target: HTMLElement) {
  const root = createRoot(target)
  const card = target.closest<HTMLElement>('.work-object')
  const params = new URLSearchParams(location.search)
  const frame = params.get('frame')
  const poster = !card && frame && Object.hasOwn(frames, frame) ? frame as Frame : undefined
  const nativeSize = matchMedia('(min-height: 906px)')
  const render = (playback: Playback) => root.render(
    <EverAssist playback={playback} full={!card && (params.has('full') || nativeSize.matches)} poster={poster} />
  )
  if (!card) {
    const preview = () => render(poster ? 'still' : 'play')
    nativeSize.addEventListener('change', preview)
    return preview()
  }

  // The host chooses the active object, including visibility and touch policy.
  let timer: number | undefined
  let active = card.hasAttribute('data-preview')
  const start = () => {
    window.clearTimeout(timer)
    active = true
    render('play')
  }
  const stop = () => {
    if (!active) return
    active = false
    render('settle')
    timer = window.setTimeout(() => render('still'), 760)
  }
  card.addEventListener('workpreviewstart', start)
  card.addEventListener('workpreviewend', stop)
  card.addEventListener('focus', () => { if (card.matches(':focus-visible')) start() })
  card.addEventListener('blur', () => { if (!card.hasAttribute('data-preview')) stop() })
  render(active ? 'play' : 'still')
}

document.querySelectorAll<HTMLElement>('[data-everassist]').forEach(mount)
