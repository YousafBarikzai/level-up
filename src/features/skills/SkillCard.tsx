import { Link } from 'react-router-dom'
import type { Skill } from '../../domain/types'
import { levelFromXp } from '../../domain/levels'
import { SkillTile } from '../../components/ui/primitives'
import { AscentBar } from '../../components/ui/Progress'

export function SkillCard({ skill, xp, questCount, compact }: { skill: Skill; xp: number; questCount?: number; compact?: boolean }) {
  const info = levelFromXp(xp)
  return (
    <Link
      to={`/skills/${skill.id}`}
      aria-label={`${skill.name}, level ${info.level}`}
      className={`card press flex flex-col gap-3 p-3.5 ${compact ? 'w-[148px] shrink-0 snap-start' : ''} ${skill.archived ? 'opacity-75' : ''}`}
    >
      <div className="flex items-center justify-between">
        <SkillTile icon={skill.icon} color={skill.color} />
        <span className="num text-[0.9375rem] font-bold" style={{ color: skill.color }}>Lv {info.level}</span>
      </div>
      <div className="min-w-0">
        <p className="line-clamp-2 font-semibold leading-tight">{skill.name}</p>
        {!compact && questCount !== undefined && (
          <p className="mt-0.5 text-[0.75rem] text-ink3">{questCount} {questCount === 1 ? 'mission' : 'missions'}</p>
        )}
      </div>
      <AscentBar value={info.progress} size="sm" color={skill.color} label={`${skill.name} XP progress`} />
    </Link>
  )
}
