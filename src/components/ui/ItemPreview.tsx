import type { Item } from '../../domain/items'
import { Scene } from '../art/Scene'
import { Nova, useNovaLook } from '../fx/Nova'
import { AscentBar } from './Progress'
import { FramedAvatar, Nameplate, usePlayerLook } from './PlayerParts'
import { Icon } from './Icon'
import { MyShip } from '../ship/Ship'

export const THEME_SWATCH: Record<string, [string, string]> = {
  aurora: ['#6F4FF5', '#19D9A2'], ember: ['#C2410C', '#FFA66B'], tide: ['#0E7490', '#67D4EE'], moss: ['#15803D', '#86E0A3'],
  rose: ['#BE185D', '#FF9CC2'], void: ['#A21CAF', '#F0A5FF'], solar: ['#B45309', '#F5C451'],
}
const CEL_ICON: Record<string, string> = { rays: 'Sun', petals: 'Leaf', meteors: 'Sparkles', lanterns: 'Flame' }

/** Draws any item on the player's own Nova or profile, so what you see is what you get. */
export function ItemPreview({ item, size = 72 }: { item: Item; size?: number }) {
  const nova = useNovaLook()
  const me = usePlayerLook()
  const k = item.key
  switch (item.slot) {
    case 'paint': case 'finish': return <MyShip size={size * 0.86} label={item.name} thrust="off" over={{ [item.slot]: k }} />
    case 'shield': return <MyShip size={size * 0.86} label={item.name} thrust="off" shieldOn over={{ shield: k, shieldMk: 4 }} />
    case 'engine': case 'wings': case 'cockpit': return <MyShip size={size} label={item.name} crop={item.slot} over={{ [item.slot]: k }} />
    case 'head': case 'face': case 'neck': case 'back': case 'fx':
      return <Nova size={size} label={item.name} stage={2} skin={nova.skin} custom={nova.custom} form={nova.form} {...{ [item.slot]: k }} />
    case 'form': return <Nova size={size} label={item.name} stage={nova.stage} skin={nova.skin} custom={nova.custom} form={k} />
    case 'nova': return <Nova size={size} label={item.name} stage={nova.stage} skin={k} custom={nova.custom ?? { accent: '#7C5CFF', accent2: '#FFD0DE', body: '#F4F5FF' }} form={nova.form} />
    case 'idle': return <Nova size={size} label={item.name} stage={1} skin={nova.skin} custom={nova.custom} form={nova.form} idle={k} mood="proud" />
    case 'bg': return <span className="block overflow-hidden rounded-[12px]" style={{ width: size * 1.25, height: size * 0.9 }}><Scene name={k} drift={false} /></span>
    case 'frame': return <span style={{ padding: size * 0.08 }}><FramedAvatar icon={me.icon} color={me.color} frame={k} size={size * 0.78} /></span>
    case 'plate': return <Nameplate plate={k} className="text-[0.8125rem] font-bold">{me.name.split(' ')[0].slice(0, 9)}</Nameplate>
    case 'emblem': return <span className="flex items-center justify-center rounded-full border border-gold/70 bg-[#2a2210] text-gold" style={{ width: size * 0.62, height: size * 0.62 }}><Icon name={k} size={size * 0.34} /></span>
    case 'title': return <span className="num px-1 text-center text-[0.9375rem] font-bold leading-tight text-gold">{k === 'rank' ? 'Your rank' : item.name}</span>
    case 'xpbar': return <span className="block" style={{ width: size * 1.2 }}><AscentBar value={0.66} skin={k} size="lg" label={`${item.name} XP bar`} /></span>
    case 'theme': { const [a, b] = THEME_SWATCH[k] ?? THEME_SWATCH.aurora; return <svg width={size * 0.72} height={size * 0.72} viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2 L36 11 V29 L20 38 L4 29 V11 Z" fill={a} /><path d="M20 2 L36 11 V29 L20 20 Z" fill={b} /></svg> }
    case 'celebrate': return <span className="flex items-center justify-center text-gold" style={{ width: size * 0.7, height: size * 0.7 }}><Icon name={CEL_ICON[k] ?? 'Star'} size={size * 0.44} /></span>
  }
}
