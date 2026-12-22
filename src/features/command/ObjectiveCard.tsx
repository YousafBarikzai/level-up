import { useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import { Button } from '../../components/ui/primitives'
import { AscentBar } from '../../components/ui/Progress'
import { useUiStore } from '../../store/useUiStore'
import type { Need, Objective } from '../../domain/objective'

const left = (n: Need) => (n.done ? '' : n.unit === 'xp' ? `${(n.want - n.have).toLocaleString('en-GB')} XP to go` : n.unit === 'coins' ? `${n.want - n.have} coins to go` : `${n.have} of ${n.want}`)

/** The one thing to aim for, what it needs, and how far off it is. */
export function ObjectiveCard({ o }: { o: Objective }) {
  const nav = useNavigate()
  const touring = useUiStore((s) => s.tour !== null)
  const hue = o.target?.region.hue ?? 'var(--color-gold)'
  const go = o.kind === 'jump' ? () => nav(`/map?go=${o.target!.region.key}`) : o.kind === 'upgrade' ? () => nav('/hangar?s=engine') : o.kind === 'chart' ? () => nav(`/map/${o.target!.region.key}`) : undefined
  return (
    <section aria-label="Current objective" className="facet" style={{ ['--facet-line' as string]: hue }}>
      <div className="p-4 pl-5">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.1875rem] font-bold leading-tight">{o.title}</h2>
            <p className="mt-0.5 text-[0.8125rem] leading-snug text-ink2">{o.why}</p>
          </div>
          {go && !touring && <Button className="shrink-0 whitespace-nowrap" onClick={go}>{o.kind === 'jump' ? 'Set course' : o.kind === 'upgrade' ? 'Upgrade' : 'Go there'}</Button>}
        </div>
        {o.needs.length > 0 && (
          <ul className="mt-3 space-y-2.5">
            {o.needs.map((n) => (
              <li key={n.label}>
                <p className="mb-1 flex items-center justify-between text-[0.8125rem]"><span className={`flex items-center gap-1.5 font-semibold ${n.done ? 'text-emerald' : ''}`}>{n.done && <Check size={14} strokeWidth={3} aria-hidden="true" />}{n.label}</span><span className="num text-ink2">{left(n)}</span></p>
                <AscentBar size="sm" value={n.want ? n.have / n.want : 1} color={n.done ? 'var(--color-emerald)' : n.unit === 'coins' ? 'var(--color-gold)' : hue} label={`${n.label}, ${Math.round((n.want ? n.have / n.want : 1) * 100)} percent`} />
              </li>
            ))}
          </ul>
        )}
        {o.kind === 'reach' && <p className="mt-3 text-[0.8125rem] text-ink2">About <b className="num text-ink">{o.missionsAway}</b> {o.missionsAway === 1 ? 'mission' : 'missions'} away. Every one below moves the ship.</p>}
      </div>
    </section>
  )
}
