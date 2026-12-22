import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Plus } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Nova } from '../../components/fx/Nova'
import { Button, Field, Segmented, SkillTile, inputCls } from '../../components/ui/primitives'
import { ColorPicker, IconPicker } from '../../components/ui/Pickers'
import { MyShip } from '../../components/ship/Ship'
import { HowToPlay } from '../command/Notes'
import { DEFAULT_SHIP } from '../../domain/ship'
import { useUiStore } from '../../store/useUiStore'
import { AvatarPicker } from '../profile/EditProfile'
import { useGameStore } from '../../store/useGameStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { SKILL_COLORS, SKILL_PRESETS } from '../../domain/presets'
import { DIFFICULTIES, DIFFICULTY_XP } from '../../domain/xp'
import type { Difficulty, Recurrence } from '../../domain/types'

interface CustomSkill { key: string; name: string; icon: string; color: string }
const LABEL: Record<Difficulty, string> = { trivial: 'Trivial', easy: 'Easy', medium: 'Medium', hard: 'Hard', epic: 'Epic' }

export function OnboardingScreen() {
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [nameErr, setNameErr] = useState('')
  const [ship, setShip] = useState('')
  const [icon, setIcon] = useState('Sword')
  const [color, setColor] = useState(SKILL_COLORS[0])
  const [picked, setPicked] = useState<string[]>([])
  const [customs, setCustoms] = useState<CustomSkill[]>([])
  const [adding, setAdding] = useState(false)
  const [cName, setCName] = useState('')
  const [cIcon, setCIcon] = useState('Sparkles')
  const [cColor, setCColor] = useState(SKILL_COLORS[4])
  const [qTitle, setQTitle] = useState('')
  const [qTouched, setQTouched] = useState(false)
  const [qDiff, setQDiff] = useState<Difficulty>('easy')
  const [qRec, setQRec] = useState<Recurrence>('daily')
  const [qSkill, setQSkill] = useState('')

  const TOTAL = 5
  const selectedKeys = [...picked, ...customs.map((c) => c.key)]
  const skillOptions = [
    ...SKILL_PRESETS.filter((p) => picked.includes(p.key)).map((p) => ({ key: p.key, name: p.name })),
    ...customs.map((c) => ({ key: c.key, name: c.name })),
  ]
  const activeSkill = qSkill && selectedKeys.includes(qSkill) ? qSkill : selectedKeys[0] ?? ''
  const preset = SKILL_PRESETS.find((p) => p.key === activeSkill)
  const suggestion = preset?.starterQuest

  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))
  const addCustom = () => {
    const n = cName.trim()
    if (!n) return
    setCustoms((c) => [...c, { key: `custom-${Date.now()}`, name: n, icon: cIcon, color: cColor }])
    setCName(''); setCIcon('Sparkles'); setAdding(false)
  }
  const next = () => {
    if (step === 1 && !name.trim()) { setNameErr('Tell us what to call you'); return }
    if (step === 3 && selectedKeys.length === 0) { skipSkills(); return }
    if (step === 3) {
      // prefill first quest from suggestion
      const sg = SKILL_PRESETS.find((p) => p.key === selectedKeys[0])?.starterQuest
      if (sg && !qTouched) { setQTitle(sg.title); setQDiff(sg.difficulty); setQRec(sg.recurrence) }
      setQSkill(selectedKeys[0])
    }
    setStep((s) => s + 1)
  }
  const skipSkills = () => {
    const defaults = ['revision', 'habits', 'calisthenics']
    setPicked(defaults)
    const sg = SKILL_PRESETS.find((p) => p.key === defaults[0])!.starterQuest
    if (!qTouched) { setQTitle(sg.title); setQDiff(sg.difficulty); setQRec(sg.recurrence) }
    setQSkill(defaults[0]); setStep(4)
  }

  const finish = (withQuest: boolean) => {
    const g = useGameStore.getState()
    g.createProfile(name || 'Player', icon, color)
    if (ship.trim()) g.renameShip(ship)
    const idByKey: Record<string, string> = {}
    for (const p of SKILL_PRESETS) if (picked.includes(p.key)) idByKey[p.key] = g.addSkill({ name: p.name, icon: p.icon, color: p.color, category: p.category })
    for (const c of customs) idByKey[c.key] = g.addSkill({ name: c.name, icon: c.icon, color: c.color, category: 'Custom' })
    if (withQuest && qTitle.trim()) {
      g.addQuest({ title: qTitle, skillIds: idByKey[activeSkill] ? [idByKey[activeSkill]] : [], difficulty: qDiff, recurrence: qRec, tier: 'side' })
    }
    useUiStore.getState().queueCelebrations([{ type: 'launch' }])
  }

  const slide = reduced ? {} : { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.2 } }

  return (
    <div className="fixed inset-0 mx-auto flex max-w-[560px] flex-col" style={{ '--glow': '#7C5CFF' } as React.CSSProperties}>
      <div className="atmos" />
      <div className="relative z-10 flex h-14 shrink-0 items-center justify-between px-4" style={{ marginTop: 'var(--sat)' }}>
        <div className="flex gap-1.5" role="progressbar" aria-label="Setup progress" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1}>
          {Array.from({ length: TOTAL }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-violet' : i < step ? 'w-1.5 bg-violet-soft' : 'w-1.5 bg-white/15'}`} />
          ))}
        </div>
        {step >= 1 && step < 4 && (
          <button type="button" className="press h-11 px-3 text-[0.9375rem] font-semibold text-ink2"
            onClick={() => (step === 1 ? (setName(name.trim() || 'Player'), setStep(2)) : step === 2 ? setStep(3) : skipSkills())}>
            Skip
          </button>
        )}
      </div>

      <div className="scroll-area relative z-10 flex-1 px-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={step} {...slide} className="pb-6">
            {step === 0 && (
              <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-5 text-center">
                <div className="relative"><MyShip size={176} thrust="idle" className="sh-hover" /><div className="absolute -bottom-2 -right-14"><Nova size={104} stage={1} mood="happy" /></div></div>
                <div>
                  <h1 className="text-[1.75rem] font-bold leading-tight">This ship runs<br />on real life</h1>
                  <p className="mx-auto mt-3 max-w-[30ch] text-ink2">I’m Nova. You do the missions, I’ll look after the engine.</p>
                </div>
                <div className="w-full text-left"><HowToPlay /></div>
              </div>
            )}
            {step === 1 && (
              <div className="space-y-6 pt-4">
                <div><h1 className="text-[1.5rem] font-bold leading-tight">Who is flying?</h1><p className="mt-1.5 text-ink2">And what is painted on the side of the ship? You can change both later.</p></div>
                <Field label="Your name" error={nameErr}>
                  {(id) => <input id={id} autoFocus className={inputCls} value={name} maxLength={24} placeholder="Your name" autoComplete="given-name"
                    onChange={(e) => { setName(e.target.value); setNameErr('') }} onKeyDown={(e) => e.key === 'Enter' && next()} />}
                </Field>
                <Field label="Ship name">
                  {(id) => <input id={id} className={inputCls} value={ship} maxLength={20} placeholder={DEFAULT_SHIP.name} onChange={(e) => setShip(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && next()} />}
                </Field>
              </div>
            )}
            {step === 2 && (
              <div className="space-y-6 pt-4">
                <div><h1 className="text-[1.5rem] font-bold leading-tight">Choose your look</h1></div>
                <div className="flex flex-col items-center gap-2">
                  <Avatar icon={icon} color={color} size={88} />
                  <p className="font-semibold">{name.trim() || 'Player'}</p>
                  <p className="micro !text-gold">Lv 1 · Novice</p>
                </div>
                <AvatarPicker icon={icon} color={color} onIcon={setIcon} />
                <div className="space-y-2"><p className="text-[0.8125rem] font-medium text-ink2">Ring colour</p><ColorPicker value={color} onChange={setColor} /></div>
              </div>
            )}
            {step === 3 && (
              <div className="space-y-5 pt-4">
                <div><h1 className="text-[1.5rem] font-bold leading-tight">What are you training?</h1><p className="mt-1.5 text-ink2">Pick a few skills. You can change these any time.</p></div>
                <div className="grid grid-cols-2 gap-3">
                  {SKILL_PRESETS.map((p) => {
                    const on = picked.includes(p.key)
                    return (
                      <button key={p.key} type="button" aria-pressed={on} onClick={() => toggle(p.key)}
                        className="press relative flex min-h-[88px] flex-col items-start gap-2 rounded-[16px] border p-3 text-left"
                        style={on ? { borderColor: p.color, background: `color-mix(in srgb, ${p.color} 12%, var(--color-s1))` } : { borderColor: 'var(--color-line)', background: 'var(--color-s1)' }}>
                        <SkillTile icon={p.icon} color={p.color} size={36} />
                        <span className="text-[0.875rem] font-semibold leading-tight">{p.name}</span>
                        {on && <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full text-bg" style={{ background: p.color }}><Check size={13} strokeWidth={3.5} /></span>}
                      </button>
                    )
                  })}
                  {customs.map((c) => (
                    <div key={c.key} className="relative flex min-h-[88px] flex-col items-start gap-2 rounded-[16px] border p-3" style={{ borderColor: c.color, background: `color-mix(in srgb, ${c.color} 12%, var(--color-s1))` }}>
                      <SkillTile icon={c.icon} color={c.color} size={36} />
                      <span className="text-[0.875rem] font-semibold leading-tight">{c.name}</span>
                      <button type="button" aria-label={`Remove ${c.name}`} onClick={() => setCustoms((x) => x.filter((y) => y.key !== c.key))}
                        className="press absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-ink2">×</button>
                    </div>
                  ))}
                  {!adding && (
                    <button type="button" onClick={() => setAdding(true)} className="press flex min-h-[88px] flex-col items-center justify-center gap-1.5 rounded-[16px] border border-dashed border-line-strong text-ink2">
                      <Plus size={22} /><span className="text-[0.8125rem] font-semibold">Custom skill</span>
                    </button>
                  )}
                </div>
                {adding && (
                  <div className="card space-y-4 p-4">
                    <Field label="Custom skill name">{(id) => <input id={id} className={inputCls} value={cName} maxLength={32} placeholder="e.g. Guitar" onChange={(e) => setCName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addCustom()} />}</Field>
                    <IconPicker value={cIcon} color={cColor} onChange={setCIcon} />
                    <ColorPicker value={cColor} onChange={setCColor} />
                    <div className="flex gap-3">
                      <Button variant="secondary" full onClick={() => setAdding(false)}>Cancel</Button>
                      <Button full onClick={addCustom} disabled={!cName.trim()}>Add skill</Button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {step === 4 && (
              <div className="space-y-5 pt-4">
                <div><h1 className="text-[1.5rem] font-bold leading-tight">Your first mission</h1><p className="mt-1.5 text-ink2">Small and doable is best. Finishing it moves the ship.</p></div>
                <Field label="Mission">
                  {(id) => <input id={id} className={inputCls} value={qTitle} maxLength={80} placeholder={suggestion?.title ?? 'e.g. Read for 15 minutes'}
                    onChange={(e) => { setQTitle(e.target.value); setQTouched(true) }} />}
                </Field>
                {skillOptions.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[0.8125rem] font-medium text-ink2">Skill</p>
                    <div className="flex flex-wrap gap-2">
                      {skillOptions.map((o) => (
                        <button key={o.key} type="button" aria-pressed={activeSkill === o.key}
                          onClick={() => { setQSkill(o.key); const sg = SKILL_PRESETS.find((p) => p.key === o.key)?.starterQuest; if (sg && !qTouched) { setQTitle(sg.title); setQDiff(sg.difficulty); setQRec(sg.recurrence) } }}
                          className={`press h-10 rounded-full border px-3.5 text-sm font-medium ${activeSkill === o.key ? 'border-transparent bg-violet text-white' : 'border-line-strong bg-s2 text-ink2'}`}>{o.name}</button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="space-y-2"><p className="text-[0.8125rem] font-medium text-ink2">Difficulty</p>
                  <Segmented label="Difficulty" value={qDiff} onChange={setQDiff} options={DIFFICULTIES.map((d) => ({ value: d, label: LABEL[d], sub: `+${DIFFICULTY_XP[d]}` }))} /></div>
                <div className="space-y-2"><p className="text-[0.8125rem] font-medium text-ink2">Repeats</p>
                  <Segmented label="Repeats" value={qRec} onChange={setQRec} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'once', label: 'One-off' }]} /></div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="relative z-10 shrink-0 space-y-2 px-5 pt-3" style={{ paddingBottom: 'max(16px, var(--sab))' }}>
        {step < 4 ? (
          <Button size="lg" full onClick={next}>{step === 0 ? 'Begin' : step === 3 && selectedKeys.length === 0 ? 'Use suggested skills' : 'Continue'}</Button>
        ) : (
          <>
            <Button size="lg" full onClick={() => finish(true)} disabled={!qTitle.trim()}>Launch</Button>
            <Button variant="ghost" full onClick={() => finish(false)}>Skip, I’ll add missions later</Button>
          </>
        )}
        {step > 0 && step < 4 && <Button variant="ghost" full onClick={() => setStep(step - 1)}>Back</Button>}
        {step === 4 && <Button variant="ghost" full onClick={() => setStep(3)}>Back</Button>}
      </div>
    </div>
  )
}
