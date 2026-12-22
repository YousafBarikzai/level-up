import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Field, Segmented, inputCls } from '../../components/ui/primitives'
import { IconPicker } from '../../components/ui/Pickers'
import type { NodeGoal, TreeNode } from '../../domain/types'
import { goalText } from '../../domain/trees'
import { useGameStore } from '../../store/useGameStore'

export function NodeForm({ skillId, color, node, parent, onClose, onSaved, onDelete }: {
  skillId: string; color: string; node?: TreeNode; parent?: string; onClose: () => void; onSaved: (id: string) => void; onDelete?: () => void
}) {
  const [title, setTitle] = useState(node?.title ?? '')
  const [detail, setDetail] = useState(node?.detail ?? '')
  const [icon, setIcon] = useState(node?.icon ?? 'Star')
  const [type, setType] = useState<NodeGoal['type']>(node?.goal.type ?? 'sessions')
  const [n, setN] = useState(node && node.goal.type !== 'check' ? node.goal.n : 5)
  const [err, setErr] = useState('')
  const goal: NodeGoal = type === 'check' ? { type } : { type, n: Math.max(1, Math.min(type === 'level' ? 100 : 999, Math.round(n) || 1)) }
  const save = () => {
    if (!title.trim()) return setErr('Name this milestone')
    const id = useGameStore.getState().saveNode(skillId, { id: node?.id, title, detail, icon, goal, parents: node?.parents ?? (parent ? [parent] : []) })
    if (id) onSaved(id)
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title={node ? 'Edit milestone' : 'New milestone'} footer={
      <div className="flex gap-3">{node && onDelete && <Button variant="danger" size="lg" className="!px-4" aria-label="Remove node" onClick={onDelete}><Trash2 size={18} /></Button>}<Button size="lg" full onClick={save}>{node ? 'Save' : 'Grow branch'}</Button></div>}>
      <div className="space-y-5 pb-2">
        <Field label="Milestone" error={err}>{(id) => <input id={id} className={inputCls} value={title} maxLength={32} placeholder="e.g. Score from outside the box" onChange={(e) => { setTitle(e.target.value); setErr('') }} />}</Field>
        <Field label="What it means (optional)">{(id) => <input id={id} className={inputCls} value={detail} maxLength={80} onChange={(e) => setDetail(e.target.value)} />}</Field>
        <div>
          <p className="mb-2 text-[0.8125rem] font-medium text-ink2">How is it earned?</p>
          <Segmented label="Goal type" value={type} onChange={setType} options={[{ value: 'sessions', label: 'Sessions' }, { value: 'level', label: 'Skill level' }, { value: 'check', label: 'I decide' }]} />
          <div className="mt-2 flex min-h-12 items-center gap-3">
            {type !== 'check' && <input aria-label="How many" inputMode="numeric" className={`${inputCls} !w-20 text-center`} value={n || ''} onChange={(e) => setN(Number(e.target.value.replace(/[^0-9]/g, '').slice(0, 3)))} />}
            <p className="text-[0.875rem] text-ink2">{goalText(goal)}.</p>
          </div>
        </div>
        <IconPicker value={icon} onChange={setIcon} color={color} />
      </div>
    </Sheet>
  )
}
