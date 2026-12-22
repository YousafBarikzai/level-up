import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Chip, Field, Segmented, inputCls } from '../../components/ui/primitives'
import { ColorPicker } from '../../components/ui/Pickers'
import { Icon } from '../../components/ui/Icon'
import { BossArt } from '../../components/ui/BossArt'
import { ItemPreview } from '../../components/ui/ItemPreview'
import { DIFFICULTY_BOSS, objectiveText, scaleBoss, type BossTemplate } from '../../domain/bosses'
import { ITEMS } from '../../domain/items'
import type { BossArtKey, BossDifficulty, BossObjective } from '../../domain/types'
import { useGameStore, type BossInput } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'

const ARTS: BossArtKey[] = ['titan', 'sloth', 'guardian', 'shade', 'hydra', 'golem', 'siren', 'moth', 'wyrm', 'elite']
const DIFFS = Object.keys(DIFFICULTY_BOSS) as BossDifficulty[]

/** Summon a known boss at a chosen difficulty, or forge one of your own. */
export function SummonSheet({ template: t, onClose }: { template?: BossTemplate; onClose: () => void }) {
  const nav = useNavigate()
  const skills = Object.values(useGameStore((s) => s.skills)).filter((s) => !s.archived).sort((a, b) => a.order - b.order)
  const [diff, setDiff] = useState<BossDifficulty>('normal')
  const [skillId, setSkillId] = useState('')
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [art, setArt] = useState<BossArtKey>('shade')
  const [color, setColor] = useState('#6D7CFF')
  const [type, setType] = useState<BossObjective['type']>('completions')
  const [target, setTarget] = useState('5')
  const [phases, setPhases] = useState<'1' | '2' | '3' | '4'>('2')
  const [err, setErr] = useState('')

  const fight = (input: BossInput) => {
    const id = useGameStore.getState().addBoss(input)
    onClose(); nav(`/bosses/${id}`)
    useUiStore.getState().queueCelebrations([{ type: 'intro', boss: useGameStore.getState().bosses[id] }])
  }
  const focus = skills.length > 0 && (
    <div>
      <p className="mb-2 text-[0.8125rem] font-medium text-ink2">Which missions hurt it?</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Focus skill">
        <Chip active={!skillId} onClick={() => setSkillId('')}>Any skill</Chip>
        {skills.map((s) => <Chip key={s.id} active={skillId === s.id} color={s.color} onClick={() => setSkillId(s.id)}><Icon name={s.icon} size={15} />{s.name}</Chip>)}
      </div>
    </div>
  )

  if (t) {
    const sc = scaleBoss(t, diff)
    const obj = t.objective.type === 'completions' ? { ...sc.objective, skillId: skillId || undefined } as BossObjective : sc.objective
    const drops = ITEMS.filter((i) => i.unlock.kind === 'boss' && i.unlock.key === t.key)
    return (
      <Sheet open onClose={onClose} title={t.name} footer={<Button size="lg" full onClick={() => fight({ name: t.name, description: t.description, art: t.art, color: t.color, objective: obj, xpReward: sc.xpReward, template: t.key, plus: t.plus, difficulty: diff, phases: sc.phases })}>Fight</Button>}>
        <div className="space-y-5 pb-2">
          <div className="flex justify-center rounded-[18px]" style={{ background: `radial-gradient(60% 80% at 50% 50%, ${t.color}40, transparent 75%)` }}><BossArt art={t.art} color={t.color} size={168} phase={DIFFS.indexOf(diff) + 1} /></div>
          <p className="text-ink2">{t.description}</p>
          <Segmented label="Difficulty" value={diff} onChange={setDiff} options={DIFFS.map((d) => ({ value: d, label: DIFFICULTY_BOSS[d].label, sub: `+${scaleBoss(t, d).xpReward} XP` }))} />
          <p className="font-semibold">{objectiveText(obj, skills.find((s) => s.id === skillId)?.name)} <span className="font-normal text-ink3">in {sc.phases} phases</span></p>
          {t.objective.type === 'completions' && focus}
          {drops.length > 0 && <div className="flex items-center gap-4">{drops.map((d) => <div key={d.id} className="flex items-center gap-2"><span aria-hidden="true"><ItemPreview item={d} size={52} /></span><span className="text-[0.8125rem]"><span className="block font-semibold">{d.name}</span><span className="text-ink3">First win</span></span></div>)}</div>}
        </div>
      </Sheet>
    )
  }

  const n = Math.max(1, Math.min(365, Number(target) || 1))
  // your own goal, your own number: the reward follows the work so a boss cannot be a shortcut
  const xp = Math.min(3000, Math.max(30, Math.round((n * (type === 'streak' ? 28 : 25)) / 10) * 10))
  const forge = () => {
    if (!name.trim()) return setErr('Give your boss a name')
    fight({ name, description: desc, art, color, xpReward: xp, phases: Number(phases), objective: type === 'completions' ? { type, target: n, skillId: skillId || undefined } : { type, target: n } })
  }
  return (
    <Sheet open onClose={onClose} title="Forge a boss" footer={<Button size="lg" full onClick={forge}>Forge boss <span className="num opacity-90">+{xp} XP</span></Button>}>
      <div className="space-y-5 pb-2">
        <div className="flex justify-center rounded-[18px]" style={{ background: `radial-gradient(60% 80% at 50% 50%, ${color}40, transparent 75%)` }}><BossArt art={art} color={color} size={140} phase={Number(phases)} /></div>
        <Field label="Boss name" error={err}>{(id) => <input id={id} className={inputCls} value={name} maxLength={40} placeholder="e.g. Maths Mock Exam" onChange={(e) => { setName(e.target.value); setErr('') }} />}</Field>
        <Field label="What are you really fighting? (optional)">{(id) => <input id={id} className={inputCls} value={desc} maxLength={120} onChange={(e) => setDesc(e.target.value)} />}</Field>
        <div role="radiogroup" aria-label="Boss look" className="grid grid-cols-5 gap-2">
          {ARTS.map((a) => <button key={a} type="button" role="radio" aria-checked={art === a} aria-label={a} onClick={() => setArt(a)} className={`press still flex h-[64px] items-center justify-center overflow-hidden rounded-[12px] ${art === a ? 'bg-s3 shadow-[inset_0_0_0_2px_var(--color-violet-soft)]' : 'bg-s2'}`}><BossArt art={a} color={color} size={54} /></button>)}
        </div>
        <ColorPicker value={color} onChange={setColor} />
        <div className="space-y-3">
          <Segmented label="Objective" value={type} onChange={setType} options={[{ value: 'completions', label: 'Missions' }, { value: 'oneoff', label: 'One-offs' }, { value: 'streak', label: 'Streak' }]} />
          <div className="flex items-center gap-3"><input aria-label="How many" inputMode="numeric" className={`${inputCls} !w-20 text-center`} value={target} onChange={(e) => setTarget(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))} /><p className="text-ink2">{objectiveText({ type, target: n } as BossObjective, skills.find((s) => s.id === skillId)?.name)}.</p></div>
        </div>
        {type === 'completions' && focus}
        <div><p className="mb-2 text-[0.8125rem] font-medium text-ink2">Phases</p><Segmented label="Phases" value={phases} onChange={setPhases} options={(['1', '2', '3', '4'] as const).map((v) => ({ value: v, label: v }))} /></div>
      </div>
    </Sheet>
  )
}
