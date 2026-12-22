import { useEffect, useMemo, useState } from 'react'
import { GitBranchPlus, Layers, Lock, Pencil } from 'lucide-react'
import type { Skill, SkillTree } from '../../domain/types'
import { defaultTree, goalText, treeViews, type NodeView } from '../../domain/trees'
import { COINS } from '../../domain/coins'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { revealItems } from '../../hooks/useComplete'
import { haptic } from '../../hooks/useFeedback'
import { Icon } from '../../components/ui/Icon'
import { Button, IconButton } from '../../components/ui/primitives'
import { AscentBar } from '../../components/ui/Progress'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { NodeForm } from './NodeForm'
import { TreePicker } from './TreePicker'

const ROW = 104, W = 360, TOP = 46
const cx = (x: number) => 40 + x * 70
const cy = (y: number) => TOP + y * ROW
const HEX = 'M0 -29 L25.1 -14.5 V14.5 L0 29 L-25.1 14.5 V-14.5 Z'

/** The skill's tree: tap a node to read it, unlock it when its goal is met, or grow your own branches. */
export function SkillTreeView({ skill }: { skill: Skill }) {
  const stored = useGameStore((s) => s.trees[skill.id])
  const completions = useGameStore((s) => s.completions)
  const setTree = useGameStore((s) => s.setTree)
  useEffect(() => { if (!stored) setTree(skill.id, defaultTree(skill)) }, [stored, skill, setTree])
  if (!stored) return null
  return <Tree skill={skill} tree={stored} completions={completions} />
}

function Tree({ skill, tree, completions }: { skill: Skill; tree: SkillTree; completions: Parameters<typeof treeViews>[2] }) {
  const nodes = useMemo(() => treeViews(tree, skill.id, completions), [tree, skill.id, completions])
  const first = nodes.find((n) => n.state === 'ready') ?? nodes.find((n) => n.state === 'open') ?? nodes[nodes.length - 1]
  const [sel, setSel] = useState(first?.id ?? '')
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<{ id?: string; parent?: string } | null>(null)
  const [picker, setPicker] = useState(false)
  const [del, setDel] = useState(false)
  const [lit, setLit] = useState<{ id: string; key: number } | null>(null)
  const node = nodes.find((n) => n.id === sel) ?? first
  const got = nodes.filter((n) => n.state === 'unlocked').length
  const rows = Math.max(...nodes.map((n) => n.y)) + 1
  const H = rows * ROW + 14
  const byId = new Map(nodes.map((n) => [n.id, n]))

  const unlock = (n: NodeView) => {
    const res = useGameStore.getState().unlockNode(skill.id, n.id)
    if (!res) return
    const ui = useUiStore.getState()
    setLit({ id: n.id, key: Date.now() })
    haptic([12, 60, 24])
    ui.pushToast({ kind: 'info', title: `${n.title} unlocked`, subtitle: `+${COINS.node} coins` }, 2800)
    ui.novaReact('proud', 'A new branch!', 3000)
    ui.say(`${n.title} unlocked`)
    const items = revealItems(res.newItems)
    if (items.length) setTimeout(() => useUiStore.getState().queueCelebrations([{ type: 'item', ids: items }]), 1500)
  }

  return (
    <section aria-label="Skill tree" className="mt-7">
      <header className="flex items-center">
        <div className="min-w-0 flex-1"><h2 className="truncate text-[1.25rem] font-bold leading-tight">{tree.name}</h2><p className="num text-[0.8125rem] text-ink3">{got} of {nodes.length} unlocked</p></div>
        <IconButton label="Change tree" onClick={() => setPicker(true)}><Layers size={19} /></IconButton>
        <IconButton label={editing ? 'Finish editing' : 'Edit tree'} aria-pressed={editing} className={editing ? 'bg-violet !text-white' : ''} onClick={() => setEditing((v) => !v)}><Pencil size={18} /></IconButton>
      </header>

      <div className="relative -mx-4 mt-1 overflow-hidden" style={{ background: `radial-gradient(70% 60% at 50% 0%, ${skill.color}1f, transparent 70%)` }}>
        <div className="relative mx-auto" style={{ width: W, maxWidth: '100%', aspectRatio: `${W} / ${H}` }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden="true" style={{ overflow: 'visible' }}>
            {nodes.flatMap((n) => n.parents.map((pid) => {
              const p = byId.get(pid)
              if (!p) return null
              const x0 = cx(p.x), y0 = cy(p.y) + 29, x1 = cx(n.x), y1 = cy(n.y) - 29, m = (y0 + y1) / 2
              const d = `M${x0} ${y0} C${x0} ${m} ${x1} ${m} ${x1} ${y1}`
              const on = n.state === 'unlocked', open = p.state === 'unlocked'
              return <g key={`${pid}-${n.id}`}>
                <path d={d} fill="none" stroke={open ? skill.color : 'rgba(255,255,255,.14)'} strokeOpacity={open && !on ? 0.45 : 1} strokeWidth={on ? 4 : 2.5} strokeDasharray={on ? undefined : '3 6'} strokeLinecap="round" />
                {lit?.id === n.id && <path key={lit.key} d={d} fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" pathLength={1} className="tree-surge" />}
              </g>
            }))}
            {nodes.map((n) => {
              const on = n.state === 'unlocked', ready = n.state === 'ready'
              const frac = n.target ? n.current / n.target : 0
              return (
                <g key={n.id} transform={`translate(${cx(n.x)} ${cy(n.y)})`}>
                  {ready && <path d={HEX} className="nv-pulse" fill="#F5C451" fillOpacity=".22" transform="scale(1.35)" />}
                  {n.id === node?.id && <path d={HEX} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.5" transform="scale(1.24)" strokeLinejoin="round" />}
                  <path d={HEX} fill={on ? skill.color : 'var(--color-s2)'} stroke={on ? '#fff' : ready ? '#F5C451' : n.state === 'open' ? skill.color : 'rgba(255,255,255,.16)'} strokeOpacity={on ? 0.55 : 1} strokeWidth={ready ? 3 : 2} strokeLinejoin="round" />
                  {n.state === 'open' && frac > 0 && <path d={HEX} fill="none" stroke={skill.color} strokeWidth="4.5" strokeLinejoin="round" pathLength={1} strokeDasharray={`${frac} 1`} />}
                  {lit?.id === n.id && <path key={lit.key} d={HEX} fill="none" stroke="#fff" strokeWidth="3" className="tree-ring" strokeLinejoin="round" />}
                </g>
              )
            })}
          </svg>
          {nodes.map((n) => (
            <button key={n.id} type="button" onClick={() => { setSel(n.id); if (editing) setForm({ id: n.id }) }}
              aria-label={`${n.title}, ${n.state === 'unlocked' ? 'unlocked' : n.state === 'ready' ? 'ready to unlock' : n.state === 'open' ? `${n.current} of ${n.target}` : 'locked'}`} aria-current={n.id === node?.id ? 'true' : undefined}
              className="absolute flex h-[92px] w-[76px] -translate-x-1/2 flex-col items-center" style={{ left: `${(cx(n.x) / W) * 100}%`, top: `${((cy(n.y) - 30) / H) * 100}%` }}>
              <span className="flex h-[60px] items-center justify-center" style={{ color: n.state === 'unlocked' ? '#0A0D18' : n.state === 'ready' ? '#F5C451' : n.state === 'open' ? skill.color : 'var(--color-ink3)' }}>
                {editing ? <Pencil size={18} /> : n.state === 'locked' ? <Lock size={16} /> : <Icon name={n.icon} size={24} />}
              </span>
              <span className={`line-clamp-2 rounded-[5px] bg-[#0B0F1E]/90 px-1 text-center text-[0.6875rem] font-semibold leading-[1.2] ${n.state === 'locked' ? 'text-ink3' : ''}`}>{n.title}</span>
            </button>
          ))}
        </div>
      </div>

      {editing ? (
        <div className="mt-4 flex items-center gap-3"><p className="flex-1 text-[0.875rem] text-ink2">Tap a node to change it, or grow one from “{node?.title}”.</p><Button onClick={() => setForm({ parent: node?.id })}><GitBranchPlus size={18} />Add</Button></div>
      ) : node && (
        <div className="facet mt-4" style={{ ['--facet-line' as string]: node.state === 'ready' ? 'var(--color-gold)' : node.state === 'unlocked' ? skill.color : 'rgba(255,255,255,.14)' }} aria-live="polite">
          <div className="flex items-center gap-4 p-4 pl-5">
            <div className="min-w-0 flex-1">
              <h3 className="font-bold leading-tight">{node.title}</h3>
              {node.detail && <p className="mt-0.5 text-[0.875rem] text-ink2">{node.detail}</p>}
              <p className="mt-1.5 text-[0.8125rem] text-ink3">{node.state === 'unlocked' ? `Unlocked ${new Date(tree.unlocked[node.id]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : node.state === 'locked' ? `Opens after ${node.parents.map((p) => byId.get(p)).filter((p) => p && p.state !== 'unlocked').map((p) => p!.title).join(' and ')}` : goalText(node.goal)}</p>
              {node.state === 'open' && <div className="mt-2.5 flex items-center gap-3"><AscentBar size="sm" value={node.current / node.target} color={skill.color} label={`${node.title} progress`} /><span className="num text-[0.75rem] text-ink3">{node.current}/{node.target}</span></div>}
            </div>
            {node.state === 'ready' && <Button data-tour="unlock" className="whitespace-nowrap !bg-gold !text-bg !shadow-none" onClick={() => unlock(node)}>Unlock</Button>}
          </div>
        </div>
      )}
      {form && <NodeForm key={form.id ?? 'new'} skillId={skill.id} color={skill.color} node={form.id ? tree.nodes.find((n) => n.id === form.id) : undefined} parent={form.parent}
        onClose={() => setForm(null)} onSaved={(id) => setSel(id)} onDelete={tree.nodes.length > 1 ? () => setDel(true) : undefined} />}
      <ConfirmDialog open={del} title={`Remove “${node?.title}”?`} body="Branches that grew from it are joined to the node above." confirmLabel="Remove node" onCancel={() => setDel(false)}
        onConfirm={() => { useGameStore.getState().removeNode(skill.id, sel); setDel(false); setForm(null) }} />
      {picker && <TreePicker skill={skill} tree={tree} onClose={() => setPicker(false)} />}
    </section>
  )
}
