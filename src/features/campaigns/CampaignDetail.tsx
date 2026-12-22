import { useState } from 'react'
import { Lock, Pencil, Trash2, Undo2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { Button, EmptyState, IconButton } from '../../components/ui/primitives'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { CheckMark } from '../../components/ui/CheckMark'
import { AscentBar } from '../../components/ui/Progress'
import { Icon } from '../../components/ui/Icon'
import { MyNova } from '../../components/fx/Nova'
import { campaignProgress } from '../../domain/campaigns'
import { DIFFICULTY_XP } from '../../domain/xp'
import { completeStep, pointOf, undoWithNote } from '../../hooks/useComplete'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { CampaignForm } from './CampaignsScreen'

/** The road itself: a winding trail with Nova waiting at the current step. */
export function CampaignDetail() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const c = useGameStore((s) => s.campaigns[id])
  const completions = useGameStore((s) => s.completions)
  const skill = useGameStore((s) => (c?.skillId ? s.skills[c.skillId] : undefined))
  const queue = useUiStore((s) => s.queueCelebrations)
  const [edit, setEdit] = useState(false)
  const [del, setDel] = useState(false)
  if (!c) return <Screen title="Campaign" back><EmptyState icon="Map" title="This road is gone" body="The campaign may have been deleted." action={<Button onClick={() => nav('/campaigns')}>All campaigns</Button>} /></Screen>
  const p = campaignProgress(c, completions)
  const last = [...completions].reverse().find((x) => x.questId.startsWith(`camp:${c.id}:`))
  const X = [50, 74, 60, 30, 26, 46]
  const H = 118
  const px = (i: number) => X[i % X.length]
  const path = (n: number) => p.steps.slice(0, n + 1).map((_, i) => { const x = px(i), y = i * H + 38; if (!i) return `M${x} ${y}`; const x0 = px(i - 1), y0 = y - H; return `C${x0} ${y0 + H * 0.55} ${x} ${y - H * 0.55} ${x} ${y}` }).join(' ')
  const curIdx = p.steps.findIndex((s) => s.state === 'current')
  return (
    <Screen title={c.title} back glow={c.color} right={<><IconButton label="Edit campaign" onClick={() => setEdit(true)}><Pencil size={19} /></IconButton><IconButton label="Delete campaign" onClick={() => setDel(true)}><Trash2 size={19} /></IconButton></>}>
      {c.description && <p className="text-ink2">{c.description}</p>}
      <div className="mt-3 flex items-center gap-3"><AscentBar value={p.pct} color={c.color} size="lg" label={`${c.title} progress`} /><span className="num font-bold" style={{ color: c.color }}>{Math.round(p.pct * 100)}%</span></div>
      {skill && <p className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-ink3"><Icon name={skill.icon} size={14} style={{ color: skill.color }} />Also trains {skill.name}</p>}

      {p.current ? (
        <section aria-label="Current step" className="facet mt-5" style={{ ['--facet-line' as string]: c.color }}>
          <div className="p-5">
            <p className="text-[0.8125rem] font-semibold" style={{ color: c.color }}>Step {curIdx + 1} of {p.steps.length}</p>
            <h2 className="mt-1 text-[1.25rem] font-bold leading-tight">{p.current.title}</h2>
            {p.current.detail && <p className="mt-1 text-ink2">{p.current.detail}</p>}
            {p.current.target > 1 && (
              <div className="mt-3 flex flex-wrap gap-1.5" role="img" aria-label={`${p.current.count} of ${p.current.target} done`}>
                {Array.from({ length: p.current.target }, (_, i) => <span key={i} className="h-2.5 min-w-2.5 max-w-8 flex-1 rounded-[3px]" style={{ background: i < p.current!.count ? c.color : 'rgba(255,255,255,.12)', transition: 'background .4s' }} />)}
              </div>
            )}
            <div className="mt-4 flex gap-2">
              <Button size="lg" className="flex-1" onClick={(e) => completeStep(c.id, pointOf(e.currentTarget))}>{p.current.target > 1 ? 'Log a session' : 'Mark as done'} <span className="num opacity-90">+{DIFFICULTY_XP[p.current.difficulty]}</span></Button>
              {last && <IconButton label="Undo last session" className="!h-[52px] !w-[52px] bg-s2" onClick={() => undoWithNote(last.id, last.xp)}><Undo2 size={19} /></IconButton>}
            </div>
          </div>
        </section>
      ) : (
        <div className="mt-6 flex flex-col items-center text-center"><MyNova size={120} mood="proud" /><p className="mt-2 text-[1.125rem] font-bold">You walked the whole road.</p><Button variant="secondary" className="mt-3" onClick={() => queue([{ type: 'campaign', campaign: c }])}>Replay the finale</Button></div>
      )}

      <section aria-label="Steps" className="relative mt-6" style={{ height: p.steps.length * H }}>
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${p.steps.length * H}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={path(p.steps.length - 1)} fill="none" stroke="rgba(255,255,255,.13)" strokeWidth="5" strokeDasharray="2 12" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {p.doneCount > 0 && <path d={path(Math.min(p.doneCount, p.steps.length - 1))} fill="none" stroke={c.color} strokeWidth="6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        </svg>
        <ol>
          {p.steps.map((s, i) => {
            const x = px(i), right = x < 50
            return (
              <li key={s.id} aria-current={s.state === 'current' ? 'step' : undefined} className="absolute inset-x-0" style={{ top: i * H }}>
                <span className="absolute flex h-[52px] w-[52px] -translate-x-1/2 items-center justify-center rounded-full border-[3px] bg-bg" style={{ left: `${x}%`, top: 12, borderColor: s.state === 'locked' ? 'rgba(255,255,255,.16)' : c.color }}>
                  {s.state === 'done' ? <CheckMark done size={30} /> : s.state === 'locked' ? <Lock size={17} className="text-ink3" /> : <span className="num text-[1.125rem] font-bold">{i + 1}</span>}
                </span>
                {s.state === 'current' && <span className="absolute -translate-x-1/2" style={{ left: `${x + (right ? -17 : 17)}%`, top: 0 }}><MyNova size={62} mood="happy" /></span>}
                <div className={`absolute w-[42%] ${right ? '' : 'text-right'}`} style={{ top: 20, ...(right ? { left: `calc(${x}% + 38px)` } : { right: `calc(${100 - x}% + 38px)` }) }}>
                  <p className={`line-clamp-2 text-[0.875rem] font-semibold leading-snug ${s.state === 'locked' ? 'text-ink3' : ''}`}>{s.title}</p>
                  {s.target > 1 && <p className="num text-[0.75rem] text-ink3">{s.count}/{s.target}</p>}
                </div>
              </li>
            )
          })}
        </ol>
      </section>
      {edit && <CampaignForm campaignId={c.id} onClose={() => setEdit(false)} />}
      <ConfirmDialog open={del} title="Delete this campaign?" confirmLabel="Delete campaign" body="The road disappears, but the XP and history you earned on it stay." onCancel={() => setDel(false)}
        onConfirm={() => { useGameStore.getState().deleteCampaign(c.id); setDel(false); nav('/campaigns', { replace: true }) }} />
    </Screen>
  )
}
