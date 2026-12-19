import { Check } from 'lucide-react'
import { SKILL_COLORS, SKILL_ICONS } from '../../domain/presets'
import { Icon } from './Icon'
import { onColor } from './color'

export function IconPicker({ value, color, onChange }: { value: string; color: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Icon" className="grid grid-cols-8 gap-1.5">
      {SKILL_ICONS.map((n) => (
        <button
          key={n} type="button" role="radio" aria-checked={value === n} aria-label={n}
          onClick={() => onChange(n)}
          className={`press flex aspect-square min-h-10 items-center justify-center rounded-[10px] ${value === n ? '' : 'bg-s2 text-ink2'}`}
          style={value === n ? { background: color, color: onColor(color) } : undefined}
        >
          <Icon name={n} size={18} />
        </button>
      ))}
    </div>
  )
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label="Colour" className="grid grid-cols-5 gap-2.5">
      {SKILL_COLORS.map((c) => (
        <button
          key={c} type="button" role="radio" aria-checked={value === c} aria-label={`Colour ${c}`}
          onClick={() => onChange(c)}
          className="press flex h-11 items-center justify-center rounded-full"
          style={{ background: c }}
        >
          {value === c && <Check size={18} className="text-bg" strokeWidth={3.5} />}
        </button>
      ))}
    </div>
  )
}
