import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import type { Campaign } from '../../domain/types'
import { campaignProgress, type StepView } from '../../domain/campaigns'
import { useGameStore } from '../../store/useGameStore'
import { completeStep, pointOf } from '../../hooks/useComplete'
import { Button } from '../../components/ui/primitives'
import { DIFFICULTY_XP } from '../../domain/xp'

/** The chain of steps as a route. The current step sits a little higher and glows. */
export function StepTrail({ steps, color }: { steps: StepView[]; color: string }) {
  const n = steps.length
  const x = (i: number) => (n === 1 ? 150 : 10 + (i / (n - 1)) * 280)
  const y = (i: number) => 18 + (i % 2 ? 8 : -2)
  const reached = steps.filter((s) => s.state === 'done').length
  const d = (to: number) => steps.slice(0, to + 1).map((_, i) => `${i ? 'L' : 'M'}${x(i)} ${y(i)}`).join(' ')
  return (
    <svg viewBox="0 0 300 40" className="w-full" aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d={d(n - 1)} stroke="rgba(255,255,255,.16)" strokeWidth="2.5" strokeDasharray="3 5" fill="none" />
      {reached > 0 && <path d={d(Math.min(reached, n - 1))} stroke={color} strokeWidth="3" fill="none" strokeLinejoin="round" />}
      {steps.map((s, i) => s.state === 'done' ? <circle key={s.id} cx={x(i)} cy={y(i)} r="6" fill={color} />
        : s.state === 'current' ? <g key={s.id}><circle className="nv-pulse" cx={x(i)} cy={y(i)} r="12" fill={color} fillOpacity=".25" /><circle cx={x(i)} cy={y(i)} r="8" fill="var(--color-bg)" stroke={color} strokeWidth="3" /><circle cx={x(i)} cy={y(i)} r="3" fill="#fff" /></g>
          : <circle key={s.id} cx={x(i)} cy={y(i)} r="5" fill="var(--color-s2)" stroke="rgba(255,255,255,.25)" strokeWidth="1.5" />)}
    </svg>
  )
}

export function CampaignRibbon({ campaign }: { campaign: Campaign }) {
  const completions = useGameStore((s) => s.completions)
  const p = campaignProgress(campaign, completions)
  const cur = p.current
  return (
    <div>
      <Link to={`/campaigns/${campaign.id}`} className="press block" aria-label={`Open campaign ${campaign.title}`}>
        <span className="mb-2 flex items-center justify-between gap-2"><span className="truncate text-ink2">{campaign.title}</span><span className="num flex shrink-0 items-center text-[0.8125rem] text-ink3">{p.doneCount}/{p.steps.length}<ChevronRight size={16} /></span></span>
        <StepTrail steps={p.steps} color={campaign.color} />
      </Link>
      {cur && (
        <div className="mt-2 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug">{cur.title}</p>
            <p className="num text-[0.8125rem] text-ink3">{cur.target > 1 ? `${cur.count} of ${cur.target} · ` : ''}+{DIFFICULTY_XP[cur.difficulty]} XP</p>
          </div>
          <Button variant="secondary" aria-label={`Log ${cur.title}`} onClick={(e) => completeStep(campaign.id, pointOf(e.currentTarget))}>Done one</Button>
        </div>
      )}
    </div>
  )
}
