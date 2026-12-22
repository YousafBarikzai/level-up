import { memo, useId } from 'react'
import { placeSvg } from './placeArt'

/** A destination as seen from space. `k="unknown"` draws an unidentified signal. */
export const Place = memo(function Place({ k, size, className = '', still = false }: { k: string; size: number | string; className?: string; still?: boolean }) {
  const u = 'p' + useId().replace(/[^a-zA-Z0-9]/g, '')
  return <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" className={`${still ? 'still' : ''} ${className}`} style={{ overflow: 'visible', display: 'block' }} dangerouslySetInnerHTML={{ __html: placeSvg(k, u) }} />
})

/** Drifting star layers in plain CSS: cheap enough to leave running behind a whole screen. */
export function Stars({ hue = '#6F4FF5', hue2 = '#19D9A2', fast = false }: { hue?: string; hue2?: string; fast?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: `radial-gradient(70% 46% at 82% 14%, ${hue}4d, transparent 72%), radial-gradient(80% 50% at 8% 78%, ${hue2}2e, transparent 70%), #060814` }}>
      <span className={`st-layer st-far ${fast ? 'st-fast' : ''}`} /><span className={`st-layer st-near ${fast ? 'st-fast' : ''}`} />
    </div>
  )
}
