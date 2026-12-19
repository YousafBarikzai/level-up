import { useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Chip, Field, Segmented, inputCls } from '../../components/ui/primitives'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Icon } from '../../components/ui/Icon'
import { DIFFICULTIES, DIFFICULTY_XP } from '../../domain/xp'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import type { Difficulty, Recurrence, Tier } from '../../domain/types'

const DIFF_LABEL: Record<Difficulty, string> = { trivial: 'Trivial', easy: 'Easy', medium: 'Medium', hard: 'Hard', epic: 'Epic' }

export function QuestFormSheet({ questId, skillId, onClose, onSwitchToSkill }: {
  questId?: string; skillId?: string; onClose: () => void; onSwitchToSkill: () => void
}) {
  const quest = useGameStore((s) => (questId ? s.quests[questId] : undefined))
  const skillsMap = useGameStore((s) => s.skills)
  const skills = Object.values(skillsMap).filter((s) => !s.archived || quest?.skillIds.includes(s.id)).sort((a, b) => a.order - b.order)
  const toast = useUiStore((s) => s.pushToast)

  const [title, setTitle] = useState(quest?.title ?? '')
  const [skillIds, setSkillIds] = useState<string[]>(quest?.skillIds.filter((id) => skillsMap[id]) ?? (skillId ? [skillId] : []))
  const [difficulty, setDifficulty] = useState<Difficulty>(quest?.difficulty ?? 'easy')
  const [customXp, setCustomXp] = useState(quest?.customXp ? String(quest.customXp) : '')
  const [recurrence, setRecurrence] = useState<Recurrence>(quest?.recurrence ?? 'daily')
  const [tier, setTier] = useState<Tier>(quest?.tier ?? 'side')
  const [dueDate, setDueDate] = useState(quest?.dueDate ?? '')
  const [notes, setNotes] = useState(quest?.notes ?? '')
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const custom = Math.round(Number(customXp))
  const xpShown = custom > 0 ? custom : DIFFICULTY_XP[difficulty]

  const save = () => {
    if (!title.trim()) { setError('What do you need to do?'); return }
    const input = {
      title, notes, skillIds, difficulty, customXp: custom > 0 ? Math.min(custom, 5000) : undefined,
      recurrence, tier, dueDate: recurrence === 'once' ? dueDate : '',
    }
    const { addQuest, updateQuest } = useGameStore.getState()
    if (quest) { updateQuest(quest.id, input); toast({ kind: 'info', title: 'Quest updated' }, 2000) }
    else { addQuest(input); toast({ kind: 'info', title: 'Quest created', subtitle: `+${xpShown} XP when completed` }, 2500) }
    onClose()
  }

  return (
    <>
      <Sheet
        open onClose={onClose} title={quest ? 'Edit quest' : 'New quest'}
        headerRight={!quest ? (
          <button type="button" onClick={onSwitchToSkill} className="press h-11 whitespace-nowrap rounded-full px-2 text-[0.8125rem] font-semibold text-violet-soft">+ Skill</button>
        ) : undefined}
        footer={<Button size="lg" full onClick={save}>{quest ? 'Save changes' : 'Create quest'}</Button>}
      >
        <form className="space-y-5 pb-2" onSubmit={(e) => { e.preventDefault(); save() }}>
          <Field label="Quest" error={error}>
            {(id) => (
              <input id={id} className={inputCls} value={title} maxLength={80} placeholder="e.g. Revise 1 page of Surah Al-Mulk"
                onChange={(e) => { setTitle(e.target.value); setError('') }} />
            )}
          </Field>

          <div className="space-y-2">
            <p className="text-[0.8125rem] font-medium text-ink2">Skills {skills.length > 0 && <span className="text-ink3">· XP goes to each</span>}</p>
            {skills.length === 0 ? (
              <button type="button" onClick={onSwitchToSkill} className="press w-full rounded-[12px] border border-dashed border-line-strong p-3 text-left text-ink2">
                No skills yet. <span className="font-semibold text-violet-soft">Create your first skill</span>
              </button>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <Chip key={s.id} active={skillIds.includes(s.id)} color={s.color}
                    onClick={() => setSkillIds((cur) => (cur.includes(s.id) ? cur.filter((x) => x !== s.id) : [...cur, s.id]))}>
                    <Icon name={s.icon} size={15} /> {s.name}
                  </Chip>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-[0.8125rem] font-medium text-ink2">Difficulty</p>
            <Segmented label="Difficulty" value={difficulty} onChange={setDifficulty}
              options={DIFFICULTIES.map((d) => ({ value: d, label: DIFF_LABEL[d], sub: `+${DIFFICULTY_XP[d]}` }))} />
            <div className="flex items-center justify-between gap-3 pt-1">
              <label htmlFor="cxp" className="text-[0.8125rem] text-ink2">Custom XP <span className="text-ink3">(optional)</span></label>
              <input id="cxp" inputMode="numeric" pattern="[0-9]*" className={`${inputCls} !h-11 !w-28 text-right`} placeholder={String(DIFFICULTY_XP[difficulty])}
                value={customXp} onChange={(e) => setCustomXp(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))} />
            </div>
            <p className="text-[0.8125rem] text-ink3">Reward: <span className="num font-bold text-violet-soft">+{xpShown} XP</span> (streak bonus on top)</p>
          </div>

          <div className="space-y-2">
            <p className="text-[0.8125rem] font-medium text-ink2">Repeats</p>
            <Segmented label="Repeats" value={recurrence} onChange={setRecurrence}
              options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'once', label: 'One-off' }]} />
          </div>

          <div className="space-y-2">
            <p className="text-[0.8125rem] font-medium text-ink2">Importance</p>
            <Segmented label="Importance" value={tier} onChange={setTier}
              options={[{ value: 'side', label: 'Side quest' }, { value: 'main', label: 'Main quest' }]} />
          </div>

          {recurrence === 'once' && (
            <Field label="Due date (optional)">
              {(id) => <input id={id} type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />}
            </Field>
          )}

          <Field label="Notes (optional)">
            {(id) => <textarea id={id} className={`${inputCls} !h-24 py-3`} value={notes} maxLength={300} onChange={(e) => setNotes(e.target.value)} />}
          </Field>

          {quest && <Button type="button" variant="danger" full onClick={() => setConfirmDelete(true)}>Delete quest</Button>}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Sheet>
      {quest && (
        <ConfirmDialog
          open={confirmDelete} title="Delete quest?" confirmLabel="Delete quest"
          body={`“${quest.title}” will be deleted. XP you already earned from it is kept in your history.`}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => { useGameStore.getState().deleteQuest(quest.id); setConfirmDelete(false); toast({ kind: 'info', title: 'Quest deleted' }, 2000); onClose() }}
        />
      )}
    </>
  )
}
