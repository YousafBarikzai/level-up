import { type ButtonHTMLAttributes, type ReactNode, useId } from 'react'
import { Icon } from './Icon'
import { onColor } from './color'

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export function Button({
  variant = 'primary', size = 'md', full, className = '', children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'md' | 'lg'; full?: boolean; ref?: React.Ref<HTMLButtonElement> }) {
  const v: Record<BtnVariant, string> = {
    primary: 'bg-violet text-white shadow-[0_6px_20px_-8px_rgba(124,92,255,0.8)]',
    secondary: 'bg-s2 text-ink border border-line-strong',
    ghost: 'bg-transparent text-ink2',
    danger: 'bg-danger/15 text-danger border border-danger/30',
  }
  return (
    <button
      {...rest}
      className={`press inline-flex items-center justify-center gap-2 rounded-[14px] font-semibold disabled:opacity-40 disabled:pointer-events-none ${
        size === 'lg' ? 'h-[52px] px-6 text-base' : 'h-11 px-4 text-[0.9375rem]'
      } ${full ? 'w-full' : ''} ${v[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function IconButton({ label, children, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button {...rest} aria-label={label} className={`press inline-flex h-11 w-11 items-center justify-center rounded-full text-ink2 ${className}`}>
      {children}
    </button>
  )
}

export function Card({ children, className = '', accent, onClick, ...rest }: {
  children: ReactNode; className?: string; accent?: string; onClick?: () => void
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'onClick'>) {
  return (
    <div
      {...rest}
      onClick={onClick}
      className={`card relative overflow-hidden ${onClick ? 'press cursor-pointer' : ''} ${className}`}
    >
      {accent && <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: accent }} />}
      {children}
    </div>
  )
}

export function Chip({ active, children, onClick, className = '', color, ...rest }: {
  active?: boolean; children: ReactNode; onClick?: () => void; className?: string; color?: string
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  return (
    <button
      type="button"
      {...rest}
      onClick={onClick}
      aria-pressed={rest.role ? undefined : active}
      className={`press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium ${
        active ? 'border-transparent' : 'border-line-strong bg-s2 text-ink2'
      } ${className}`}
      style={active ? { background: color ?? 'var(--color-violet)', color: color ? onColor(color) : '#fff' } : undefined}
    >
      {children}
    </button>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string; sub?: string }[]; onChange: (v: T) => void; label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1.5 rounded-[14px] bg-s2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`press flex min-h-11 flex-1 flex-col items-center justify-center rounded-[10px] px-1 text-[0.8125rem] font-semibold ${
            o.value === value ? 'bg-s3 text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]' : 'text-ink3'
          }`}
        >
          <span>{o.label}</span>
          {o.sub && <span className="num text-[0.6875rem] font-semibold text-violet-soft">{o.sub}</span>}
        </button>
      ))}
    </div>
  )
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[0.8125rem] font-medium text-ink2">{label}</label>
      {children(id)}
      {error ? <p role="alert" className="text-[0.8125rem] text-danger">{error}</p> : hint ? <p className="text-[0.8125rem] text-ink3">{hint}</p> : null}
    </div>
  )
}

export const inputCls =
  'h-12 w-full rounded-[12px] border border-line-strong bg-s2 px-3.5 text-ink placeholder:text-ink3 outline-none focus:border-violet-soft'

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-violet' : 'bg-s3'}`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

export function SkillTile({ icon, color, size = 40 }: { icon: string; color: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[12px]"
      style={{ width: size, height: size, background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} />
    </span>
  )
}

export function EmptyState({ icon, title, body, action }: { icon: string; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-s2 text-violet-soft"><Icon name={icon} size={26} /></span>
      <h3 className="text-[1.0625rem] font-semibold">{title}</h3>
      {body && <p className="max-w-[28ch] text-ink2">{body}</p>}
      {action}
    </div>
  )
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-2 flex min-h-9 items-center justify-between">
      <h2 className="text-[1.0625rem] font-bold">{title}</h2>
      {action}
    </div>
  )
}

export function StatTile({ icon, value, label, tint = 'var(--color-violet-soft)' }: { icon: ReactNode; value: ReactNode; label: string; tint?: string }) {
  return (
    <div className="card flex flex-col gap-1 p-3">
      <span style={{ color: tint }}>{icon}</span>
      <span className="num text-[1.25rem] font-bold leading-none">{value}</span>
      <span className="text-[0.75rem] text-ink3">{label}</span>
    </div>
  )
}
