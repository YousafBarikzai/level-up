import { Link } from 'react-router-dom'
import type { Skill } from '../../domain/types'
import { levelFromXp } from '../../domain/levels'
import { masteryFor } from '../../domain/skillpath'
import { treeViews } from '../../domain/trees'
import { SkillEmblem } from '../../components/ui/SkillEmblem'
import { useGameStore } from '../../store/useGameStore'

/** A skill in the list, with the outline of its tree as the progress picture. */
export function SkillRow({ skill, xp, questCount }: { skill: Skill; xp: number; questCount: number }) {
  const info = levelFromXp(xp)
  const tree = useGameStore((s) => s.trees[skill.id])
  const completions = useGameStore((s) => s.completions)
  const nodes = tree ? treeViews(tree, skill.id, completions) : []
  const ready = nodes.filter((n) => n.state === 'ready' && n.goal.type !== 'check').length
  const got = nodes.filter((n) => n.state === 'unlocked').length
  const rows = Math.max(1, ...nodes.map((n) => n.y))
  const pos = (n: { x: number; y: number }) => [6 + n.x * 13, 6 + (n.y / rows) * 48] as const
  return (
    <Link to={`/skills/${skill.id}`} aria-label={`${skill.name}, level ${info.level}`} className="press flex items-center gap-4 py-3.5">
      <span aria-hidden="true"><SkillEmblem icon={skill.icon} color={skill.color} level={info.level} size={60} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[1.0625rem] font-bold leading-tight">{skill.name}</span>
        <span className="num mt-0.5 block text-[0.8125rem] font-semibold" style={{ color: skill.color }}>Level {info.level} <span className="font-medium text-ink3">{masteryFor(info.level).name}</span></span>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full" style={{ width: `${Math.max(3, info.progress * 100)}%`, background: skill.color }} /></span>
        <span className="mt-1.5 block text-[0.75rem] text-ink3">{ready ? <span className="font-semibold text-gold">{ready === 1 ? 'A tree node is ready' : `${ready} tree nodes are ready`}</span> : `${questCount} ${questCount === 1 ? 'mission' : 'missions'}, ${got} of ${nodes.length} nodes`}</span>
      </span>
      <svg viewBox="0 0 64 60" className="h-[60px] w-16 shrink-0" aria-hidden="true">
        {nodes.flatMap((n) => n.parents.map((p) => { const a = nodes.find((x) => x.id === p); if (!a) return null; const [x0, y0] = pos(a), [x1, y1] = pos(n); return <path key={p + n.id} d={`M${x0} ${y0} L${x1} ${y1}`} stroke={n.state === 'unlocked' ? skill.color : 'rgba(255,255,255,.16)'} strokeWidth="1.6" /> }))}
        {nodes.map((n) => { const [x, y] = pos(n); return <circle key={n.id} cx={x} cy={y} r={n.state === 'ready' ? 4 : 3.2} fill={n.state === 'unlocked' ? skill.color : n.state === 'ready' && n.goal.type !== 'check' ? '#F5C451' : '#2A3157'} /> })}
      </svg>
    </Link>
  )
}
