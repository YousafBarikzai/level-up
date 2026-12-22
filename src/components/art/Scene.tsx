import { memo, useId } from 'react'
import { sceneInner } from './scenes'

/** A painted, layered backdrop. Purely decorative. */
export const Scene = memo(function Scene({ name, className = '', drift = true }: { name: string; className?: string; drift?: boolean }) {
  const uid = 'sc' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={`block h-full w-full ${drift ? 'sc-drift' : ''} ${className}`}
      dangerouslySetInnerHTML={{ __html: sceneInner(name, uid) }} />
  )
})
