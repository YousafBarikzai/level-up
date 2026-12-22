import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { Avatar } from './Avatar'
import { useGameStore } from '../../store/useGameStore'
import { equipped } from '../../domain/items'
import { rankForLevel } from '../../domain/levels'

const HEX = '50,4 90,27 90,73 50,96 10,73 10,27'
const leaf = (a: number, r = 45) => { const x = 50 + Math.cos(a) * r, y = 50 + Math.sin(a) * r; return `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI + 90).toFixed(0)})` }

/** Decorative frame around the avatar. */
function FrameArt({ frame, color }: { frame: string; color: string }) {
  switch (frame) {
    case 'hex': return <><polygon points={HEX} fill="none" stroke={color} strokeWidth="4" strokeLinejoin="round" /><polygon points={HEX} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1" strokeLinejoin="round" transform="translate(4 4) scale(.92)" /></>
    case 'laurel': return <><circle cx="50" cy="50" r="40" fill="none" stroke="#B98A2E" strokeWidth="2" />{Array.from({ length: 7 }, (_, i) => [Math.PI * (0.62 + i * 0.12), Math.PI * (0.38 - i * 0.12)]).flat().map((a, i) => <path key={i} transform={leaf(a)} d="M0 -8 Q5 -2 0 7 Q-5 -2 0 -8 Z" fill={i % 4 < 2 ? '#F5C451' : '#D9A238'} />)}</>
    case 'flame': return <><g className="nv-pulse">{Array.from({ length: 14 }, (_, i) => <path key={i} transform={leaf((i / 14) * Math.PI * 2, 43)} d="M-6 6 Q-5 -4 0 -11 Q5 -4 6 6 Z" fill={i % 2 ? '#FF8A4C' : '#FF5E3A'} />)}</g><circle cx="50" cy="50" r="40" fill="none" stroke="#FFD36B" strokeWidth="3" /></>
    case 'circuit': return <><circle cx="50" cy="50" r="44" fill="none" stroke="#22CDC0" strokeWidth="3" strokeDasharray="22 7 5 7" />{[0.3, 1.9, 3.5, 5.1].map((a) => <circle key={a} cx={50 + Math.cos(a) * 44} cy={50 + Math.sin(a) * 44} r="4.5" fill="#0A0D18" stroke="#8CF7EC" strokeWidth="2.5" />)}</>
    case 'crown': return <><circle cx="50" cy="52" r="42" fill="none" stroke="#F5C451" strokeWidth="4" /><circle cx="50" cy="52" r="46.5" fill="none" stroke="#FFF0B8" strokeWidth="1" /><path d="M30 14 L28 -8 L40 3 L50 -12 L60 3 L72 -8 L70 14 Q50 7 30 14 Z" fill="#F5C451" stroke="#FFF0B8" strokeWidth="1.5" strokeLinejoin="round" /></>
    default: return null
  }
}

export function FramedAvatar({ icon, color, frame, size = 56, emblem }: { icon: string; color: string; frame: string; size?: number; emblem?: string }) {
  if (frame === 'ring') return <span className="relative inline-flex"><Avatar icon={icon} color={color} size={size} />{emblem && <Emblem name={emblem} size={size * 0.38} />}</span>
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <span className="absolute inline-flex items-center justify-center" style={{
        width: size * 0.8, height: size * 0.8, background: `color-mix(in srgb, ${color} 18%, var(--color-s2))`, color,
        clipPath: frame === 'hex' ? 'polygon(50% 2%, 92% 26%, 92% 74%, 50% 98%, 8% 74%, 8% 26%)' : undefined, borderRadius: frame === 'hex' ? 0 : '50%',
      }}><Icon name={icon} size={size * 0.4} /></span>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" style={{ overflow: 'visible' }} aria-hidden="true"><FrameArt frame={frame} color={color} /></svg>
      {emblem && <Emblem name={emblem} size={size * 0.38} />}
    </span>
  )
}
export function Emblem({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <span className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full border border-gold/70 bg-[#2a2210] text-gold" style={{ width: size, height: size }}>
      <Icon name={name} size={size * 0.58} />
    </span>
  )
}

const PLATES: Record<string, React.CSSProperties> = {
  plain: {},
  steel: { background: 'linear-gradient(180deg,#4A5578,#2B3352)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.35)' },
  aurora: { background: 'linear-gradient(100deg,#3B2A8C,#0F6B5C)', boxShadow: 'inset 0 0 0 1px rgba(140,247,214,.45)' },
  ink: { background: '#F1EAD9', color: '#221C12', boxShadow: 'inset 0 0 0 1px #B9A779, inset 0 0 0 3px #F1EAD9, inset 0 0 0 4px #B9A779' },
  gold: { background: 'linear-gradient(180deg,#6B4C12,#3E2C0A)', color: '#FFE9A8', boxShadow: 'inset 0 0 0 1.5px #F5C451' },
}
export function Nameplate({ plate, children, className = '' }: { plate: string; children: ReactNode; className?: string }) {
  return <span className={`inline-block max-w-full truncate ${plate === 'plain' ? '' : 'rounded-[8px] px-2.5 py-0.5'} ${className}`} style={PLATES[plate] ?? {}}>{children}</span>
}

/** The player's look, already resolved against ownership. */
export function usePlayerLook() {
  const profile = useGameStore((s) => s.profile)
  const unlocked = useGameStore((s) => s.unlocked)
  const plusDemo = useGameStore((s) => s.plusDemo)
  const cosmetics = useGameStore((s) => s.cosmetics)
  const g = (slot: Parameters<typeof equipped>[1]) => equipped({ unlocked, plusDemo, cosmetics }, slot)
  return {
    icon: profile?.avatarIcon ?? 'Star', color: profile?.avatarColor ?? '#7C5CFF', name: profile?.name ?? 'Player',
    frame: g('frame'), plate: g('plate'), emblem: g('emblem'), bg: g('bg'), xpbar: g('xpbar'), celebrate: g('celebrate'),
    titleOf: (level: number) => { const t = g('title'); return t === 'rank' ? rankForLevel(level) : t },
  }
}

export function Coin({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="10.5" fill="#F5C451" /><circle cx="12" cy="12" r="10.5" fill="none" stroke="#A87415" strokeWidth="1.5" />
      <path d="M12 5.5 L17.6 8.8 V15.2 L12 18.5 L6.4 15.2 V8.8 Z" fill="none" stroke="#A87415" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}
export function CoinPill({ amount, className = '' }: { amount: number; className?: string }) {
  return (
    <span className={`num inline-flex h-8 items-center gap-1.5 rounded-full bg-black/45 pl-1.5 pr-3 text-[0.875rem] font-bold text-gold ${className}`} role="img" aria-label={`${amount} coins`}>
      <Coin size={20} />{amount.toLocaleString('en-GB')}
    </span>
  )
}
