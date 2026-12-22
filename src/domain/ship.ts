import type { GameState, ShipState, ShipSystem } from './types'

/** The ship grows a class as the player levels up. It never shrinks. */
export const SHIP_CLASSES = [
  { cls: 1, from: 1, name: 'Skiff', line: 'Small, brave and yours.' },
  { cls: 2, from: 4, name: 'Scout', line: 'Built to find things first.' },
  { cls: 3, from: 9, name: 'Ranger', line: 'At home a long way from home.' },
  { cls: 4, from: 16, name: 'Cruiser', line: 'It turns heads in every port.' },
  { cls: 5, from: 26, name: 'Odyssey', line: 'Stories are told about this one.' },
  { cls: 6, from: 40, name: 'Starlance', line: 'There is nothing left to outrun.' },
]
export function shipClass(level: number) {
  let cur = SHIP_CLASSES[0]
  for (const c of SHIP_CLASSES) if (level >= c.from) cur = c
  return cur
}
export const nextShipClass = (level: number) => SHIP_CLASSES.find((c) => c.from > level)

export interface SystemDef {
  key: ShipSystem
  name: string
  icon: string
  /** what this system is for, in one breath */
  does: string
  /** coins for each mark; index 0 is the mark you start with */
  cost: number[]
  /** the real effect of each mark */
  value: number[]
  effect: (v: number) => string
}

/** Four systems, each with a real effect. Upgrades only ever add; nothing is lost by not buying one. */
export const SYSTEMS: SystemDef[] = [
  { key: 'engine', name: 'Engine', icon: 'Rocket', does: 'Decides how far you can jump.', cost: [0, 40, 120, 260, 480], value: [1, 2, 3, 4, 5], effect: (v) => `Jump range ${v}` },
  { key: 'shield', name: 'Shield', icon: 'Shield', does: 'Keeps your streak safe while you rest.', cost: [0, 50, 110, 200, 340], value: [7, 9, 12, 16, 21], effect: (v) => `${v} days of rest cover` },
  { key: 'wings', name: 'Wings', icon: 'Coins', does: 'Carry home more coins from daily missions.', cost: [0, 50, 110, 200, 340], value: [0, 1, 2, 4, 6], effect: (v) => (v ? `+${v} ${v === 1 ? 'coin' : 'coins'} per daily mission` : 'No bonus coins yet') },
  { key: 'cockpit', name: 'Cockpit', icon: 'Radar', does: 'Scans worlds for special missions.', cost: [0, 60, 140, 260], value: [1, 2, 3, 4], effect: (v) => `${v} ${v === 1 ? 'signal' : 'signals'} per world` },
]
export const systemByKey = Object.fromEntries(SYSTEMS.map((s) => [s.key, s])) as Record<ShipSystem, SystemDef>

export const DEFAULT_SHIP: ShipState = { name: 'Wayfarer', engine: 1, wings: 1, shield: 1, cockpit: 1, colors: null }
export const MARK = ['', 'I', 'II', 'III', 'IV', 'V']
export const maxMark = (k: ShipSystem) => systemByKey[k].cost.length
export const systemValue = (s: Pick<GameState, 'ship'>, k: ShipSystem) => systemByKey[k].value[Math.min(s.ship[k], maxMark(k)) - 1]
/** coins for the next mark, or null when the system is maxed */
export const upgradeCost = (s: Pick<GameState, 'ship'>, k: ShipSystem): number | null => systemByKey[k].cost[s.ship[k]] ?? null
