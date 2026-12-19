import type { GameState } from '../../domain/types'
import type { MilestoneDef } from '../../domain/milestones'
import { Icon } from '../../components/ui/Icon'

export function MilestoneBadge({ def, unlocked, state }: { def: MilestoneDef; unlocked: boolean; state: GameState }) {
  const [cur, target] = def.measure(state)
  return (
    <div className="card flex flex-col items-center gap-2 p-3 text-center" aria-label={`${def.title}: ${unlocked ? 'unlocked' : `${Math.min(cur, target)} of ${target}`}`}>
      <div className="relative flex h-12 w-12 items-center justify-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <polygon points="50,5 91,27.5 91,72.5 50,95 9,72.5 9,27.5" fill={unlocked ? 'rgba(245,196,81,0.12)' : 'rgba(255,255,255,0.03)'} stroke={unlocked ? '#F5C451' : 'rgba(255,255,255,0.15)'} strokeWidth="5" strokeLinejoin="round" />
        </svg>
        <span className={unlocked ? 'text-gold' : 'text-ink3'}><Icon name={def.icon} size={20} /></span>
      </div>
      <div className="min-w-0">
        <p className={`text-[0.75rem] font-semibold leading-tight ${unlocked ? '' : 'text-ink2'}`}>{def.title}</p>
        <p className="mt-0.5 text-[0.6875rem] leading-tight text-ink3">{unlocked ? def.description : `${Math.min(cur, target)}/${target}`}</p>
      </div>
    </div>
  )
}
