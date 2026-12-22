import { useEffect, useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Field, SkillTile, inputCls } from '../../components/ui/primitives'
import { ColorPicker, IconPicker } from '../../components/ui/Pickers'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SKILL_COLORS } from '../../domain/presets'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'

export function SkillFormSheet({ skillId, onClose }: { skillId?: string; onClose: () => void }) {
  const skill = useGameStore((s) => (skillId ? s.skills[skillId] : undefined))
  const { addSkill, updateSkill, deleteSkill, setSkillArchived } = useGameStore.getState()
  const [name, setName] = useState(skill?.name ?? '')
  const [icon, setIcon] = useState(skill?.icon ?? 'Sparkles')
  const [color, setColor] = useState(skill?.color ?? SKILL_COLORS[0])
  const [category, setCategory] = useState(skill?.category ?? '')
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const toast = useUiStore((s) => s.pushToast)

  useEffect(() => {
    setName(skill?.name ?? ''); setIcon(skill?.icon ?? 'Sparkles'); setColor(skill?.color ?? SKILL_COLORS[0])
    setCategory(skill?.category ?? ''); setError('')
  }, [skillId]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    if (!name.trim()) { setError('Give your skill a name'); return }
    const dup = Object.values(useGameStore.getState().skills).some(
      (s) => s.id !== skillId && s.name.toLowerCase() === name.trim().toLowerCase(),
    )
    if (dup) { setError('You already have a skill with that name'); return }
    if (skill) { updateSkill(skill.id, { name, icon, color, category: category.trim() || 'Custom' }); toast({ kind: 'info', title: 'Skill updated' }, 2000) }
    else { addSkill({ name, icon, color, category: category.trim() || 'Custom' }); toast({ kind: 'info', title: 'Skill created', subtitle: `${name.trim()} · Lv 1` }, 2500) }
    onClose()
  }

  return (
    <>
      <Sheet
        open title={skill ? 'Edit skill' : 'New skill'} onClose={onClose}
        footer={<Button size="lg" full onClick={save}>{skill ? 'Save changes' : 'Create skill'}</Button>}
      >
        <form className="space-y-5 pb-2" onSubmit={(e) => { e.preventDefault(); save() }}>
          <div className="flex items-center gap-4">
            <SkillTile icon={icon} color={color} size={56} />
            <div className="flex-1">
              <Field label="Name" error={error}>
                {(id) => <input id={id} className={inputCls} value={name} maxLength={32} placeholder="e.g. Guitar" onChange={(e) => { setName(e.target.value); setError('') }} />}
              </Field>
            </div>
          </div>
          <div className="space-y-2"><p className="text-[0.8125rem] font-medium text-ink2">Icon</p><IconPicker value={icon} color={color} onChange={setIcon} /></div>
          <div className="space-y-2"><p className="text-[0.8125rem] font-medium text-ink2">Colour</p><ColorPicker value={color} onChange={setColor} /></div>
          <Field label="Category (optional)">
            {(id) => <input id={id} className={inputCls} value={category} maxLength={24} placeholder="e.g. Fitness" onChange={(e) => setCategory(e.target.value)} />}
          </Field>
          {skill && (
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="secondary" full onClick={() => { setSkillArchived(skill.id, !skill.archived); toast({ kind: 'info', title: skill.archived ? 'Skill restored' : 'Skill archived' }, 2000); onClose() }}>
                {skill.archived ? 'Restore' : 'Archive'}
              </Button>
              <Button type="button" variant="danger" full onClick={() => setConfirmDelete(true)}>Delete</Button>
            </div>
          )}
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Sheet>
      {skill && (
        <ConfirmDialog
          open={confirmDelete} title="Delete skill?" confirmLabel="Delete skill"
          body={`“${skill.name}” will be removed and unlinked from its missions. Your XP history stays in Activity, but this skill's level is lost. Archive it instead to keep the progress.`}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => { deleteSkill(skill.id); setConfirmDelete(false); toast({ kind: 'info', title: 'Skill deleted' }, 2000); onClose() }}
        />
      )}
    </>
  )
}
