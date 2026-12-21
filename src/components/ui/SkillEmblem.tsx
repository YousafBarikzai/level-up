import { Icon } from './Icon'
import { masteryFor, MASTERY } from '../../domain/skillpath'

/** Hexagon emblem: skill icon, tinted by the skill colour, ringed by mastery pips. Gold from Adept up. */
export function SkillEmblem({ icon, color, level, size = 64 }: { icon: string; color: string; level: number; size?: number }) {
  const m = masteryFor(level)
  const ring = m.index >= 2 ? '#F5C451' : color
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} role="img" aria-label={`${m.name} mastery, level ${level}`}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0" aria-hidden="true">
        <polygon points="50,4 92,27 92,73 50,96 8,73 8,27" fill={`${color}1f`} stroke={ring} strokeWidth="3.4" strokeLinejoin="round" />
        {m.index >= 3 && <polygon points="50,13 84,32 84,68 50,87 16,68 16,32" fill="none" stroke={ring} strokeOpacity=".4" strokeWidth="1.4" />}
        {MASTERY.slice(1).map((_, i) => (
          <circle key={i} cx={50 + (i - 2) * 9} cy="93" r="3" fill={i < m.index ? ring : 'rgba(255,255,255,0.14)'} />
        ))}
      </svg>
      <span style={{ color }} className="relative"><Icon name={icon} size={size * 0.42} /></span>
    </div>
  )
}
