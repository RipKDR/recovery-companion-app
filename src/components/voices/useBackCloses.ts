// The phone's Back button or gesture closes the top voice sheet, instead of leaving the page underneath it.
import { useEffect, useRef } from 'react'

/** Open layers, newest last. Each owns one history entry at the same address. */
const layers: { back: () => boolean | void }[] = []
/** Entries whose layer closed some other way and still need taking off. */
let spare = 0
let dropping = false

function drop() {
  // Not ours any more if the app has moved on to another page since.
  if (spare && window.history.state?.voiceLayer) {
    dropping = true
    window.history.go(-spare)
  }
  spare = 0
}

function onPop() {
  if (dropping) {
    dropping = false
    return
  }
  const layer = layers.at(-1)
  if (!layer) return
  if (layer.back()) window.history.pushState({ ...window.history.state, voiceLayer: true }, '')
  else layers.pop()
}

/** While `open`, Back calls `back`. Return true from it when the layer stays open, one step further back. */
export function useBackCloses(open: boolean, back: () => boolean | void) {
  const latest = useRef(back)
  useEffect(() => {
    latest.current = back
  })
  useEffect(() => {
    if (!open) return
    const layer = { back: () => latest.current() }
    window.addEventListener('popstate', onPop)
    layers.push(layer)
    // One closing as another opens hands its entry over.
    if (spare > 0) spare--
    else window.history.pushState({ ...window.history.state, voiceLayer: true }, '')
    return () => {
      const at = layers.indexOf(layer)
      if (at < 0) return
      layers.splice(at, 1)
      spare++
      queueMicrotask(drop)
    }
  }, [open])
}
