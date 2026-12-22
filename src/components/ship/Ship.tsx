import { useId, useMemo } from 'react'
import { shipSvg, type ShipLook, type ShipOpts } from './shipArt'
import { useGameStore } from '../../store/useGameStore'
import { equipped } from '../../domain/items'
import { NOVA_PALETTES } from '../../domain/cosmetics'
import { shipClass } from '../../domain/ship'
import { levelFromXp } from '../../domain/levels'
import { totalXp } from '../../domain/progress'

type Extra = Partial<Pick<ShipOpts, 'thrust' | 'shieldOn' | 'pilot'>>

/** close-ups, so a small part can fill a small tile */
export const CROP: Record<string, string> = { engine: '55 128 90 112', cockpit: '64 52 72 90', wings: '8 70 184 130' }

export function Ship({ size = 120, look, crop, thrust = 'idle', shieldOn = false, pilot, label, className = '' }: { size?: number; look: ShipLook; label?: string; className?: string; crop?: string } & Extra) {
  const uid = 'k' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const html = useMemo(() => shipSvg({ ...look, uid, thrust, shieldOn, pilot }), [look, uid, thrust, shieldOn, pilot])
  return <svg viewBox={crop ? CROP[crop] ?? '0 0 200 250' : '0 0 200 250'} width={size} height={crop === 'wings' ? size * 0.71 : crop ? size : size * 1.25} role="img" aria-label={label ?? 'Your ship'} className={className} style={{ overflow: crop && crop in CROP ? 'hidden' : 'visible' }} dangerouslySetInnerHTML={{ __html: html }} />
}

/** The player's ship: class from level, hardware from upgrades, looks from what is equipped. */
export function useShipLook(): ShipLook {
  const unlocked = useGameStore((s) => s.unlocked), plusDemo = useGameStore((s) => s.plusDemo), cosmetics = useGameStore((s) => s.cosmetics), ship = useGameStore((s) => s.ship)
  const cls = useGameStore((s) => shipClass(levelFromXp(totalXp(s)).level).cls)
  return useMemo(() => {
    const g = (slot: Parameters<typeof equipped>[1]) => equipped({ unlocked, plusDemo, cosmetics }, slot)
    return {
      cls, engineMk: ship.engine, wingsMk: ship.wings, shieldMk: ship.shield, cockpitMk: ship.cockpit, colors: ship.colors,
      paint: g('paint'), finish: g('finish'), engine: g('engine'), wings: g('wings'), shield: g('shield'), cockpit: g('cockpit'),
    }
  }, [unlocked, plusDemo, cosmetics, ship, cls])
}

/** The player's ship, with Nova at the controls. */
export function MyShip({ over, ...p }: { size?: number; over?: Partial<ShipLook>; label?: string; className?: string; crop?: string } & Extra) {
  const look = useShipLook()
  const skin = useGameStore((s) => equipped(s, 'nova')), custom = useGameStore((s) => s.cosmetics.custom)
  const name = useGameStore((s) => s.ship.name)
  const full = useMemo(() => ({ ...look, ...over }), [look, over])
  return <Ship label={`${name}, your ship`} pilot={skin === 'custom' && custom ? custom.accent2 : (NOVA_PALETTES[skin] ?? NOVA_PALETTES.aurora).accent2} {...p} look={full} />
}
