import { Icon } from './Icon'

export function Avatar({ icon, color, size = 56 }: { icon: string; color: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: `color-mix(in srgb, ${color} 14%, var(--color-s2))`, boxShadow: `0 0 0 2px ${color}` }}
    >
      <Icon name={icon} size={size * 0.46} style={{ color }} />
    </span>
  )
}
