import { Swords, Trophy } from 'lucide-react'
import { BossArt } from '../../components/ui/BossArt'
import { objectiveText, type BossProgress } from '../../domain/bosses'
import type { Boss } from '../../domain/types'

/** Health bar: drains as objectives are completed. */
export function HpBar({ hp, color, label }: { hp: number; color: string; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hp * 100)}
      className="h-2.5 w-full overflow-hidden rounded-full bg-black/40 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]">
      <div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${Math.max(hp, 0) * 100}%`, background: `linear-gradient(90deg, ${color}, #FF6B7A)` }} />
    </div>
  )
}

export function BossCard({ boss, progress, skillName, onOpen }: { boss: Boss; progress: BossProgress; skillName?: string; onOpen: () => void }) {
  const defeated = progress.defeated
  return (
    <button type="button" onClick={onOpen} aria-label={`${boss.name}. ${defeated ? 'Defeated' : `${Math.round(progress.hp * 100)} percent health left`}. Open details`}
      className="card press relative block w-full overflow-hidden p-4 text-left"
      style={{ background: `radial-gradient(90% 120% at 12% 10%, ${boss.color}22 0%, transparent 62%), var(--color-s1)` }}>
      <div className="flex items-start gap-3">
        <div className="shrink-0" style={{ filter: defeated ? 'grayscale(1) opacity(.5)' : undefined }}>
          <BossArt art={boss.art} color={boss.color} size={92} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[1.0625rem] font-semibold leading-tight">{boss.name}</h3>
            {boss.plus && <span className="micro rounded-full bg-gold/15 px-2 py-0.5 !text-gold">Elite</span>}
          </div>
          <p className="mt-1 line-clamp-2 text-[0.8125rem] text-ink2">{boss.description || objectiveText(boss.objective, skillName)}</p>
          <p className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-ink3">
            {defeated ? <Trophy size={14} className="text-gold" /> : <Swords size={14} />}
            {objectiveText(boss.objective, skillName)}
          </p>
        </div>
      </div>
      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between text-[0.8125rem]">
          <span className="num font-semibold" style={{ color: defeated ? 'var(--color-gold)' : '#FF8E99' }}>{defeated ? 'DEFEATED' : `HP ${Math.round(progress.hp * 100)}%`}</span>
          <span className="num text-ink3">{progress.label} · <span className="font-semibold text-gold">+{boss.xpReward} XP</span></span>
        </div>
        <HpBar hp={progress.hp} color={boss.color} label={`${boss.name} health`} />
      </div>
    </button>
  )
}
