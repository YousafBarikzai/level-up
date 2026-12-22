import { useEffect, useRef } from 'react'

/**
 * Lets the Android back button/gesture close the top-most overlay (sheet/dialog)
 * before navigating. Overlays share one history entry so stacking/switching is race-free.
 */
interface Entry { id: number; close: () => void }
const stack: Entry[] = []
let pushed = false
let listening = false
let seq = 0

function onPop() {
  pushed = false
  const top = stack[stack.length - 1]
  if (top) top.close()
  setTimeout(() => {
    if (stack.length && !pushed) { history.pushState({ overlay: true }, ''); pushed = true }
  }, 0)
}

function register(e: Entry) {
  if (!listening) { window.addEventListener('popstate', onPop); listening = true }
  stack.push(e)
  if (!pushed) { history.pushState({ overlay: true }, ''); pushed = true }
}

function unregister(id: number) {
  const i = stack.findIndex((e) => e.id === id)
  if (i >= 0) stack.splice(i, 1)
  setTimeout(() => {
    if (stack.length || !pushed) return
    pushed = false
    // if closing the overlay also moved to another screen, that screen is the newest entry: leave it alone
    if ((history.state as { overlay?: boolean } | null)?.overlay) history.back()
  }, 0)
}

export function useBackClose(open: boolean, onClose: () => void) {
  const ref = useRef(onClose)
  ref.current = onClose
  useEffect(() => {
    if (!open) return
    const id = ++seq
    register({ id, close: () => ref.current() })
    return () => unregister(id)
  }, [open])
}
