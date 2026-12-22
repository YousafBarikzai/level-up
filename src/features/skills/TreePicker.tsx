import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Field, inputCls } from '../../components/ui/primitives'
import type { Skill, SkillTree } from '../../domain/types'
import { buildTree, emptyTree, TREE_TEMPLATES, treeTemplateFor } from '../../domain/trees'
import { useGameStore } from '../../store/useGameStore'

/** A small silhouette of a template's branches. */
function Mini({ tree, color }: { tree: SkillTree; color: string }) {
  const at = (id: string) => tree.nodes.find((n) => n.id === id)!
  return (
    <svg viewBox="-4 -4 56 58" className="h-14 w-14 shrink-0" aria-hidden="true">
      {tree.nodes.flatMap((n) => n.parents.map((p) => <path key={p + n.id} d={`M${at(p).x * 12} ${at(p).y * 12} L${n.x * 12} ${n.y * 12}`} stroke={color} strokeOpacity=".5" strokeWidth="1.6" />))}
      {tree.nodes.map((n) => <circle key={n.id} cx={n.x * 12} cy={n.y * 12} r="3.4" fill={color} />)}
    </svg>
  )
}

export function TreePicker({ skill, tree, onClose }: { skill: Skill; tree: SkillTree; onClose: () => void }) {
  const [name, setName] = useState(tree.name)
  const [ask, setAsk] = useState<SkillTree | null>(null)
  const suggested = treeTemplateFor(skill.name)
  const progress = Object.keys(tree.unlocked).length
  const use = (t: SkillTree) => { useGameStore.getState().setTree(skill.id, t); onClose() }
  const choose = (t: SkillTree) => (progress ? setAsk(t) : use(t))
  const saveName = () => { if (name.trim() && name.trim() !== tree.name) useGameStore.getState().setTree(skill.id, { ...tree, name: name.trim() }); onClose() }
  const list = [...TREE_TEMPLATES].sort((a, b) => +(b.key === suggested) - +(a.key === suggested))
  return (
    <Sheet open onClose={onClose} title={ask ? 'Replace this tree?' : 'Skill tree'} footer={ask
      ? <div className="flex gap-3"><Button variant="secondary" size="lg" className="flex-1" onClick={() => setAsk(null)}>Keep mine</Button><Button size="lg" className="flex-1" onClick={() => use(ask)}>Replace</Button></div>
      : <Button size="lg" full onClick={saveName}>Done</Button>}>
      {ask ? <p className="pb-4 text-ink2">You have unlocked {progress} {progress === 1 ? 'node' : 'nodes'} in {tree.name}. Swapping to {ask.name} starts a fresh tree, and coins from those nodes go with it. Your XP and items stay.</p> : (
        <div className="space-y-5">
          <Field label="Tree name">{(id) => <input id={id} className={inputCls} value={name} maxLength={32} onChange={(e) => setName(e.target.value)} />}</Field>
          <div>
            <p className="text-[0.8125rem] font-medium text-ink2">Start from a template</p>
            <ul className="rows">
              {list.map((t) => { const built = buildTree(t.key); return (
                <li key={t.key}><button type="button" onClick={() => choose(built)} className="press flex w-full items-center gap-4 py-2.5 text-left">
                  <Mini tree={built} color={skill.color} />
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{t.name}</span><span className="block truncate text-[0.8125rem] text-ink3">{built.nodes.slice(-1)[0].title}</span></span>
                  {tree.template === t.key ? <span className="text-[0.75rem] font-semibold text-emerald">In use</span> : t.key === suggested ? <span className="text-[0.75rem] font-semibold text-violet-soft">Suggested</span> : null}
                </button></li>) })}
              <li><button type="button" onClick={() => choose(emptyTree(`${skill.name} tree`))} className="press flex min-h-[76px] w-full items-center gap-4 text-left"><span className="flex h-14 w-14 items-center justify-center rounded-full border border-dashed border-line-strong text-ink2"><Plus size={22} /></span><span><span className="block font-semibold">Plant your own</span><span className="block text-[0.8125rem] text-ink3">One seed. You add every branch.</span></span></button></li>
            </ul>
          </div>
        </div>
      )}
    </Sheet>
  )
}
