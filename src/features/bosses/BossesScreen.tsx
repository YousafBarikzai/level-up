import { useMemo, useState } from 'react'
import { Plus, Lock, Trash2, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { QuestHub } from '../../components/ui/QuestHub'
import { Sheet } from '../../components/ui/Sheet'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Button, Chip, EmptyState, Field, Segmented, inputCls, SectionHeader } from '../../components/ui/primitives'
import { ColorPicker } from '../../components/ui/Pickers'
import { BossArt } from '../../components/ui/BossArt'
import { BossCard, HpBar } from './BossCard'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { BOSS_TEMPLATES, bossProgress, objectiveText, type BossTemplate } from '../../domain/bosses'
import type { Boss, BossArtKey, BossObjective } from '../../domain/types'

const ARTS: { key: BossArtKey; label: string }[] = [
  { key: 'titan', label: 'Titan' }, { key: 'sloth', label: 'Sloth' }, { key: 'guardian', label: 'Guardian' }, { key: 'shade', label: 'Shade' },
]
type ObjType = BossObjective['type']

export function BossesScreen() {
  const bosses = useGameStore((s) => s.bosses)
  const quests = useGameStore((s) => s.quests)
  const completions = useGameStore((s) => s.completions)
  const skills = useGameStore((s) => s.skills)
  const [create, setCreate] = useState(false)
  const [open, setOpen] = useState<string | null>(null)

  const rows = useMemo(() => Object.values(bosses).map((b) => ({ b, p: bossProgress(b, { completions, quests }) })), [bosses, completions, quests])
  const active = rows.filter((r) => !r.p.defeated).sort((a, b) => a.p.hp - b.p.hp)
  const beaten = rows.filter((r) => r.p.defeated)
  const skillName = (b: Boss) => (b.objective.type === 'completions' && b.objective.skillId ? skills[b.objective.skillId]?.name : undefined)
  const sel = open ? rows.find((r) => r.b.id === open) : undefined

  return (
    <Screen title="Quests" right={<Button className="-mr-1 !h-10 !px-3" onClick={() => setCreate(true)}><Plus size={18} /> Boss</Button>}>
      <QuestHub />
      <p className="mb-4 text-[0.875rem] text-ink2">Bosses fall to real-world effort. Finish the objective and the boss loses health. Undo a quest and it heals.</p>

      {rows.length === 0 && (
        <div className="card"><EmptyState icon="Sword" title="No bosses yet" body="Pick a ready-made boss or forge your own from a real goal."
          action={<Button onClick={() => setCreate(true)}><Plus size={18} /> Summon a boss</Button>} /></div>
      )}

      {active.length > 0 && (
        <section aria-label="Active bosses" className="space-y-3">
          <SectionHeader title={`Active · ${active.length}`} />
          {active.map(({ b, p }) => <BossCard key={b.id} boss={b} progress={p} skillName={skillName(b)} onOpen={() => setOpen(b.id)} />)}
        </section>
      )}
      {beaten.length > 0 && (
        <section aria-label="Defeated bosses" className="mt-7 space-y-3">
          <SectionHeader title={`Defeated · ${beaten.length}`} />
          {beaten.map(({ b, p }) => <BossCard key={b.id} boss={b} progress={p} skillName={skillName(b)} onOpen={() => setOpen(b.id)} />)}
        </section>
      )}

      <BossDetail row={sel} skillName={sel ? skillName(sel.b) : undefined} onClose={() => setOpen(null)} />
      <CreateBoss open={create} onClose={() => setCreate(false)} />
    </Screen>
  )
}

function BossDetail({ row, skillName, onClose }: { row?: { b: Boss; p: ReturnType<typeof bossProgress> }; skillName?: string; onClose: () => void }) {
  const del = useGameStore((s) => s.deleteBoss)
  const queue = useUiStore((s) => s.queueCelebrations)
  const [confirm, setConfirm] = useState(false)
  const b = row?.b
  const p = row?.p
  return (
    <>
      <Sheet open={!!row} onClose={onClose} title={b?.name ?? 'Boss'}
        footer={b && (
          <div className="flex gap-3">
            <Button variant="danger" onClick={() => setConfirm(true)} aria-label="Remove boss"><Trash2 size={18} /></Button>
            {p?.defeated
              ? <Button full onClick={() => { onClose(); setTimeout(() => queue([{ type: 'boss', boss: b }]), 250) }}><Sparkles size={18} /> Replay victory</Button>
              : <Button full onClick={onClose}>Keep fighting</Button>}
          </div>
        )}>
        {b && p && (
          <div className="space-y-4">
            <div className="flex justify-center rounded-[18px] py-3" style={{ background: `radial-gradient(70% 90% at 50% 40%, ${b.color}2e, transparent 70%)` }}>
              <BossArt art={b.art} color={b.color} size={150} />
            </div>
            <p className="text-ink2">{b.description}</p>
            <div>
              <div className="mb-1.5 flex justify-between text-[0.8125rem]">
                <span className="num font-semibold" style={{ color: p.defeated ? 'var(--color-gold)' : '#FF8E99' }}>{p.defeated ? 'DEFEATED' : `HP ${Math.round(p.hp * 100)}%`}</span>
                <span className="num text-ink3">{p.label}</span>
              </div>
              <HpBar hp={p.hp} color={b.color} label={`${b.name} health`} />
            </div>
            <ul className="space-y-2 text-[0.9375rem]">
              <li className="card flex items-center justify-between p-3"><span className="text-ink2">Objective</span><span className="font-semibold">{objectiveText(b.objective, skillName)}</span></li>
              <li className="card flex items-center justify-between p-3"><span className="text-ink2">Reward</span><span className="num font-bold text-gold">+{b.xpReward} XP</span></li>
              <li className="card flex items-center justify-between p-3"><span className="text-ink2">Fight began</span><span className="num">{new Date(b.startedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span></li>
            </ul>
          </div>
        )}
      </Sheet>
      <ConfirmDialog open={confirm} title="Remove this boss?" body="Its XP reward is removed with it. Your quest history is untouched." confirmLabel="Remove"
        onCancel={() => setConfirm(false)} onConfirm={() => { if (b) del(b.id); setConfirm(false); onClose() }} />
    </>
  )
}

function CreateBoss({ open, onClose }: { open: boolean; onClose: () => void }) {
  const add = useGameStore((s) => s.addBoss)
  const skills = Object.values(useGameStore((s) => s.skills)).filter((s) => !s.archived)
  const plusDemo = useGameStore((s) => s.plusDemo)
  const say = useUiStore((s) => s.pushToast)
  const [tab, setTab] = useState<'ready' | 'custom'>('ready')
  const [skillId, setSkillId] = useState<string>('')
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [art, setArt] = useState<BossArtKey>('titan')
  const [color, setColor] = useState('#6D7CFF')
  const [type, setType] = useState<ObjType>('completions')
  const [target, setTarget] = useState(5)
  const [xp, setXp] = useState(150)
  const [err, setErr] = useState('')

  const summon = (t: BossTemplate) => {
    if (t.plus && !plusDemo) return
    const obj: BossObjective = t.objective.type === 'completions' ? { ...t.objective, skillId: skillId || undefined } : t.objective
    add({ name: t.name, description: t.description, art: t.art, color: t.color, objective: obj, xpReward: t.xpReward, template: t.key, plus: t.plus })
    say({ kind: 'info', title: `${t.name} appears`, subtitle: 'Complete quests to wear it down' }, 3000)
    onClose()
  }
  const forge = () => {
    if (!name.trim()) return setErr('Give your boss a name')
    const t = Math.max(1, Math.min(365, Math.round(target) || 1))
    const obj: BossObjective = type === 'completions' ? { type, target: t, skillId: skillId || undefined } : { type, target: t } as BossObjective
    add({ name, description: desc, art, color, objective: obj, xpReward: xp })
    say({ kind: 'info', title: `${name.trim()} appears`, subtitle: 'Complete quests to wear it down' }, 3000)
    setName(''); setDesc(''); setErr(''); onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Summon a boss"
      footer={tab === 'custom' ? <Button size="lg" full onClick={forge}>Forge boss</Button> : undefined}>
      <div className="space-y-4">
        <Segmented label="Boss source" value={tab} onChange={setTab} options={[{ value: 'ready', label: 'Ready-made' }, { value: 'custom', label: 'Custom' }]} />
        {(tab === 'custom' ? type === 'completions' : true) && skills.length > 0 && (
          <Field label="Focus skill (optional)" hint="Only quests linked to this skill deal damage to study-type bosses.">
            {() => (
              <div className="hscroll -mx-1 flex gap-2 px-1 pb-1">
                <Chip active={!skillId} onClick={() => setSkillId('')}>Any skill</Chip>
                {skills.map((s) => <Chip key={s.id} active={skillId === s.id} color={s.color} onClick={() => setSkillId(s.id)}>{s.name}</Chip>)}
              </div>
            )}
          </Field>
        )}
        {tab === 'ready' ? (
          <ul className="space-y-3">
            {BOSS_TEMPLATES.map((t) => {
              const locked = !!t.plus && !plusDemo
              return (
                <li key={t.key} className="card flex items-center gap-3 p-3" style={{ background: `radial-gradient(90% 120% at 10% 10%, ${t.color}1f, transparent 60%), var(--color-s1)` }}>
                  <BossArt art={t.art} color={t.color} size={64} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight">{t.name}</p>
                    <p className="text-[0.8125rem] text-ink3">{objectiveText(t.objective, t.needsSkill && skillId ? skills.find((s) => s.id === skillId)?.name : undefined)} · <span className="text-gold">+{t.xpReward} XP</span></p>
                    {locked && <p className="mt-0.5 text-[0.75rem] text-ink3">Plus preview. Turn on demo mode in <Link to="/plus" onClick={onClose} className="underline">Level Up Plus</Link>.</p>}
                  </div>
                  <Button variant={locked ? 'secondary' : 'primary'} disabled={locked} onClick={() => summon(t)} aria-label={`Summon ${t.name}`}>{locked ? <Lock size={16} /> : 'Fight'}</Button>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="space-y-4">
            <Field label="Boss name" error={err}>{(id) => <input id={id} className={inputCls} value={name} maxLength={40} placeholder="e.g. Maths Mock Exam" onChange={(e) => { setName(e.target.value); setErr('') }} />}</Field>
            <Field label="Story (optional)">{(id) => <input id={id} className={inputCls} value={desc} maxLength={120} placeholder="What are you really fighting?" onChange={(e) => setDesc(e.target.value)} />}</Field>
            <div>
              <p className="mb-1.5 text-[0.8125rem] font-medium text-ink2">Look</p>
              <div role="radiogroup" aria-label="Boss look" className="grid grid-cols-4 gap-2">
                {ARTS.map((a) => (
                  <button key={a.key} type="button" role="radio" aria-checked={art === a.key} onClick={() => setArt(a.key)} aria-label={a.label}
                    className={`press flex min-h-[72px] items-center justify-center rounded-[12px] border ${art === a.key ? 'border-violet-soft bg-s3' : 'border-line bg-s2'}`}>
                    <BossArt art={a.key} color={color} size={52} />
                  </button>
                ))}
              </div>
            </div>
            <ColorPicker value={color} onChange={setColor} />
            <Segmented label="Objective" value={type} onChange={setType} options={[
              { value: 'completions', label: 'Quests' }, { value: 'oneoff', label: 'One-offs' }, { value: 'streak', label: 'Streak' }]} />
            <div className="grid grid-cols-2 gap-3">
              <Field label={type === 'streak' ? 'Days' : 'How many'}>{(id) => <input id={id} type="number" inputMode="numeric" min={1} max={365} className={inputCls} value={target} onChange={(e) => setTarget(Number(e.target.value))} />}</Field>
              <Field label="XP reward">{(id) => <input id={id} type="number" inputMode="numeric" min={10} max={5000} step={10} className={inputCls} value={xp} onChange={(e) => setXp(Number(e.target.value))} />}</Field>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  )
}
