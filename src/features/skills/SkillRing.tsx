import { Link } from 'react-router-dom'
import type { Skill } from '../../domain/types'
import { levelFromXp } from '../../domain/levels'
import { Icon } from '../../components/ui/Icon'

/** A skill as a dial: colour, icon, level and progress in one small mark. A gold dot means a tree node can be unlocked. */
export function SkillRing({ skill, xp, ready = 0 }: { skill: Skill; xp: number; ready?: number }) {
  const info = levelFromXp(xp)
  const r = 31, len = 2 * Math.PI * r
  return (
    <Link to={`/skills/${skill.id}`} aria-label={`${skill.name}, level ${info.level}${ready ? ', skill tree node ready' : ''}`} className="press flex w-[72px] shrink-0 flex-col items-center gap-2">
      <span className="relative flex h-[68px] w-[68px] items-center justify-center" style={{ color: skill.color }}>
        <svg viewBox="0 0 68 68" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="34" cy="34" r={r} fill={`${skill.color}14`} stroke="rgba(255,255,255,.09)" strokeWidth="4" />
          <circle cx="34" cy="34" r={r} fill="none" stroke={skill.color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${Math.max(0.02, info.progress) * len} ${len}`} style={{ transition: 'stroke-dasharray .7s var(--ease-out)' }} />
        </svg>
        <Icon name={skill.icon} size={26} />
        <span className="num absolute -bottom-1.5 rounded-full bg-bg px-1.5 text-[0.75rem] font-bold">{info.level}</span>
        {ready > 0 && <span className="nv-pulse absolute right-0.5 top-0.5 h-3 w-3 rounded-full border-2 border-bg bg-gold" />}
      </span>
      <span className="line-clamp-2 text-center text-[0.75rem] font-medium leading-tight text-ink2">{skill.name}</span>
    </Link>
  )
}
