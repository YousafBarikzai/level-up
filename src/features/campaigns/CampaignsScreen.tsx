import { useState } from 'react'
import { ArrowDown, ArrowUp, ChevronRight, Plus, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { QuestHub } from '../../components/ui/QuestHub'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Chip, Field, IconButton, inputCls } from '../../components/ui/primitives'
import { ColorPicker, IconPicker } from '../../components/ui/Pickers'
import { Icon } from '../../components/ui/Icon'
import { StepTrail } from './CampaignRibbon'
import { CAMPAIGN_TEMPLATES, campaignProgress, type CampaignTemplate } from '../../domain/campaigns'
import { skillForCategory } from '../../domain/library'
import { COINS } from '../../domain/coins'
import { DIFFICULTY_XP } from '../../domain/xp'
import { useGameStore } from '../../store/useGameStore'
import type { CampaignStep, Difficulty } from '../../domain/types'
import { DIFF_LABEL } from '../quests/QuestCard'

export function CampaignsScreen() {
  const campaigns = useGameStore((s) => s.campaigns)
  const completions = useGameStore((s) => s.completions)
  const [preview, setPreview] = useState<CampaignTemplate | null>(null)
  const [custom, setCustom] = useState(false)
  const rows = Object.values(campaigns).map((c) => ({ c, p: campaignProgress(c, completions) })).sort((a, b) => b.c.createdAt.localeCompare(a.c.createdAt))
  const active = rows.filter((r) => !r.p.done), done = rows.filter((r) => r.p.done)
  const running = new Set(active.map((r) => r.c.template))
  return (
    <Screen title="Missions" right={<Button className="-mr-1 !h-10 !px-3" onClick={() => setCustom(true)}><Plus size={18} /> Campaign</Button>}>
      <QuestHub />
      {active.length > 0 && (
        <section aria-label="Active campaigns" className="mb-8 mt-4">
          <ul className="rows">
            {active.map(({ c, p }) => (
              <li key={c.id}><Link to={`/campaigns/${c.id}`} className="press block py-4">
                <span className="mb-1 flex items-center gap-2.5"><Icon name={c.icon} size={20} style={{ color: c.color }} /><span className="min-w-0 flex-1 truncate text-[1.0625rem] font-bold">{c.title}</span><span className="num text-[0.8125rem] text-ink3">{Math.round(p.pct * 100)}%</span></span>
                <span className="mb-3 block truncate text-[0.875rem] text-ink2">Next: {p.current?.title}</span>
                <StepTrail steps={p.steps} color={c.color} />
              </Link></li>
            ))}
          </ul>
        </section>
      )}
      <section aria-label="Start a campaign" className={active.length ? '' : 'mt-4'}>
        <h2 className="text-[1.25rem] font-bold leading-tight">{rows.length ? 'Start another' : 'Pick a road'}</h2>
        <p className="mb-1 mt-1 text-ink2">A campaign breaks a big goal into steps. Finish one and the next opens.</p>
        <ul className="rows">
          {CAMPAIGN_TEMPLATES.map((t) => (
            <li key={t.key}><button type="button" onClick={() => setPreview(t)} className="press flex min-h-[76px] w-full items-center gap-4 py-3 text-left">
              <span className="flex w-9 justify-center" style={{ color: t.color }}><Icon name={t.icon} size={30} strokeWidth={1.6} /></span>
              <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{t.title}</span><span className="mt-0.5 block text-[0.8125rem] leading-snug text-ink2">{t.description}</span></span>
              <span className="text-[0.75rem] text-ink3">{running.has(t.key) ? <span className="text-emerald">Running</span> : `${t.steps.length} steps`}</span><ChevronRight size={18} className="text-ink3" />
            </button></li>
          ))}
        </ul>
      </section>
      {done.length > 0 && (
        <section aria-label="Finished campaigns" className="mt-8">
          <h2 className="mb-1 text-[1.25rem] font-bold leading-tight">Finished</h2>
          <ul className="rows">{done.map(({ c }) => <li key={c.id}><Link to={`/campaigns/${c.id}`} className="press flex min-h-[56px] items-center gap-3"><Icon name="Trophy" size={20} className="text-gold" /><span className="flex-1 truncate font-semibold">{c.title}</span><ChevronRight size={18} className="text-ink3" /></Link></li>)}</ul>
        </section>
      )}
      {preview && <Preview t={preview} onClose={() => setPreview(null)} />}
      {custom && <CampaignForm onClose={() => setCustom(false)} />}
    </Screen>
  )
}

function Preview({ t, onClose }: { t: CampaignTemplate; onClose: () => void }) {
  const nav = useNavigate()
  const skills = Object.values(useGameStore((s) => s.skills)).filter((s) => !s.archived)
  const match = skillForCategory(t.cat, skills)
  const [skillId, setSkillId] = useState(match?.id ?? '')
  const [title, setTitle] = useState(t.title)
  const total = t.steps.reduce((n, s) => n + s.target * DIFFICULTY_XP[s.difficulty], 0)
  const start = () => {
    const id = useGameStore.getState().addCampaign({ title, description: t.description, icon: t.icon, color: t.color, skillId: skillId || undefined, steps: t.steps, template: t.key })
    onClose(); nav(`/campaigns/${id}`)
  }
  return (
    <Sheet open onClose={onClose} title={t.title} footer={<Button size="lg" full onClick={start}>Begin</Button>}>
      <p className="text-ink2">{t.description}</p>
      <p className="num mt-2 text-[0.875rem] font-semibold text-violet-soft">About {total.toLocaleString('en-GB')} XP and {COINS.campaign} bonus coins</p>
      <ol className="mt-4 space-y-0">
        {t.steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-4 pb-4">
            {i < t.steps.length - 1 && <span className="absolute left-[11px] top-7 h-[calc(100%-24px)] w-0.5 bg-white/10" />}
            <span className="num mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.75rem] font-bold" style={{ background: `${t.color}2e`, color: t.color }}>{i + 1}</span>
            <span><span className="block font-semibold leading-snug">{s.title}{s.target > 1 && <span className="num text-ink3"> ×{s.target}</span>}</span><span className="block text-[0.8125rem] text-ink2">{s.detail}</span></span>
          </li>
        ))}
      </ol>
      <div className="space-y-4 border-t border-line pt-4">
        <Field label="Name it (a subject, a surah, a language…)">{(id) => <input id={id} className={inputCls} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} />}</Field>
        {skills.length > 0 && <SkillPick label="XP also goes to" value={skillId} onChange={setSkillId} />}
      </div>
    </Sheet>
  )
}

export function SkillPick({ value, onChange, label, none = 'No skill' }: { value: string; onChange: (id: string) => void; label: string; none?: string }) {
  const skills = Object.values(useGameStore((s) => s.skills)).filter((s) => !s.archived).sort((a, b) => a.order - b.order)
  return (
    <div>
      <p className="mb-2 text-[0.8125rem] font-medium text-ink2">{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        <Chip active={!value} onClick={() => onChange('')}>{none}</Chip>
        {skills.map((s) => <Chip key={s.id} active={value === s.id} color={s.color} onClick={() => onChange(s.id)}><Icon name={s.icon} size={15} />{s.name}</Chip>)}
      </div>
    </div>
  )
}

type Draft = Omit<CampaignStep, 'id'> & { id?: string }
const LEVELS: Difficulty[] = ['easy', 'medium', 'hard', 'epic']

/** Create or edit a campaign. Editing keeps step ids, so progress already made stays put. */
export function CampaignForm({ campaignId, onClose }: { campaignId?: string; onClose: () => void }) {
  const nav = useNavigate()
  const c = useGameStore((s) => (campaignId ? s.campaigns[campaignId] : undefined))
  const [title, setTitle] = useState(c?.title ?? '')
  const [description, setDescription] = useState(c?.description ?? '')
  const [icon, setIcon] = useState(c?.icon ?? 'Star')
  const [color, setColor] = useState(c?.color ?? '#7C5CFF')
  const [skillId, setSkillId] = useState(c?.skillId ?? '')
  const [steps, setSteps] = useState<Draft[]>(c?.steps ?? [{ title: '', target: 1, difficulty: 'easy' }, { title: '', target: 3, difficulty: 'medium' }, { title: '', target: 1, difficulty: 'hard' }])
  const [err, setErr] = useState('')
  const patch = (i: number, p: Partial<Draft>) => setSteps((v) => v.map((s, n) => (n === i ? { ...s, ...p } : s)))
  const move = (i: number, d: number) => setSteps((v) => { const a = [...v]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); return a })
  const save = () => {
    const good = steps.filter((s) => s.title.trim()).map((s) => ({ ...s, title: s.title.trim(), target: Math.max(1, Math.min(99, Math.round(s.target) || 1)) }))
    if (!title.trim()) return setErr('Give your campaign a name')
    if (!good.length) return setErr('Add at least one step')
    const g = useGameStore.getState()
    if (c) {
      const used = new Set(good.map((s) => s.id))
      let n = 0
      const fresh = () => { let id: string; do id = `s${n++}`; while (used.has(id) || c.steps.some((s) => s.id === id)); used.add(id); return id }
      g.updateCampaign(c.id, { title, description, icon, color, skillId: skillId || undefined, steps: good.map((s) => ({ ...s, id: s.id ?? fresh() })) })
      onClose()
    } else { const id = g.addCampaign({ title, description, icon, color, skillId: skillId || undefined, steps: good }); onClose(); nav(`/campaigns/${id}`) }
  }
  return (
    <Sheet open onClose={onClose} title={c ? 'Edit campaign' : 'New campaign'} footer={<Button size="lg" full onClick={save}>{c ? 'Save changes' : 'Create campaign'}</Button>}>
      <div className="space-y-5 pb-2">
        <Field label="Goal" error={err}>{(id) => <input id={id} className={inputCls} value={title} maxLength={60} placeholder="e.g. Run a stall at the summer fair" onChange={(e) => { setTitle(e.target.value); setErr('') }} />}</Field>
        <Field label="Why it matters (optional)">{(id) => <input id={id} className={inputCls} value={description} maxLength={120} onChange={(e) => setDescription(e.target.value)} />}</Field>
        <div>
          <p className="mb-2 text-[0.8125rem] font-medium text-ink2">Steps, in order</p>
          <ol className="space-y-3">
            {steps.map((s, i) => (
              <li key={s.id ?? `n${i}`} className="rounded-[14px] bg-s2 p-3">
                <div className="flex items-center gap-2">
                  <span className="num w-5 text-center font-bold" style={{ color }}>{i + 1}</span>
                  <input aria-label={`Step ${i + 1}`} className={`${inputCls} !h-11 !bg-s1`} value={s.title} maxLength={70} placeholder={i === 0 ? 'A small first step' : 'Then…'} onChange={(e) => { patch(i, { title: e.target.value }); setErr('') }} />
                </div>
                <div className="mt-2 flex items-center gap-1">
                  <label className="flex items-center gap-2 text-[0.8125rem] text-ink2">Times<input aria-label={`Times for step ${i + 1}`} inputMode="numeric" className={`${inputCls} !h-11 !w-14 !bg-s1 text-center`} value={s.target || ''} onChange={(e) => patch(i, { target: Number(e.target.value.replace(/[^0-9]/g, '').slice(0, 2)) })} /></label>
                  <select aria-label={`Difficulty of step ${i + 1}`} className={`${inputCls} !h-11 !w-auto !bg-s1 !px-2`} value={s.difficulty} onChange={(e) => patch(i, { difficulty: e.target.value as Difficulty })}>{(LEVELS.includes(s.difficulty) ? LEVELS : [s.difficulty, ...LEVELS]).map((d) => <option key={d} value={d}>{DIFF_LABEL[d]}</option>)}</select>
                  <span className="flex-1" />
                  <IconButton label={`Move step ${i + 1} up`} className="!w-9 disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></IconButton>
                  <IconButton label={`Move step ${i + 1} down`} className="!w-9 disabled:opacity-30" disabled={i === steps.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></IconButton>
                  <IconButton label={`Remove step ${i + 1}`} className="!w-9" onClick={() => setSteps((v) => v.filter((_, n) => n !== i))}><X size={16} /></IconButton>
                </div>
              </li>
            ))}
          </ol>
          {steps.length < 20 && <Button variant="secondary" full className="mt-3" onClick={() => setSteps((v) => [...v, { title: '', target: 1, difficulty: 'medium' }])}><Plus size={18} />Add a step</Button>}
        </div>
        <SkillPick label="XP also goes to" value={skillId} onChange={setSkillId} />
        <IconPicker value={icon} onChange={setIcon} color={color} />
        <ColorPicker value={color} onChange={setColor} />
      </div>
    </Sheet>
  )
}
