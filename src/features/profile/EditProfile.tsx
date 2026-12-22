import { useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { Avatar } from '../../components/ui/Avatar'
import { Button, Field, inputCls } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { ColorPicker } from '../../components/ui/Pickers'
import { onColor } from '../../components/ui/color'
import { AVATAR_ICONS } from '../../domain/presets'
import { useGameStore } from '../../store/useGameStore'

export function EditProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useGameStore((s) => s.profile)!
  const update = useGameStore((s) => s.updateProfile)
  const [name, setName] = useState(profile.name)
  const [icon, setIcon] = useState(profile.avatarIcon)
  const [color, setColor] = useState(profile.avatarColor)
  const [err, setErr] = useState('')
  const save = () => { if (!name.trim()) { setErr('Name cannot be empty'); return } update({ name, avatarIcon: icon, avatarColor: color }); onClose() }
  return (
    <Sheet open={open} onClose={onClose} title="Edit profile" footer={<Button size="lg" full onClick={save}>Save</Button>}>
      <div className="space-y-5 pb-2">
        <div className="flex justify-center"><Avatar icon={icon} color={color} size={72} /></div>
        <Field label="Player name" error={err}>{(id) => <input id={id} className={inputCls} value={name} maxLength={24} onChange={(e) => { setName(e.target.value); setErr('') }} />}</Field>
        <AvatarPicker icon={icon} color={color} onIcon={setIcon} />
        <div className="space-y-2"><p className="text-[0.8125rem] font-medium text-ink2">Ring colour</p><ColorPicker value={color} onChange={setColor} /></div>
      </div>
    </Sheet>
  )
}

export function AvatarPicker({ icon, color, onIcon }: { icon: string; color: string; onIcon: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-[0.8125rem] font-medium text-ink2">Avatar</p>
      <div role="radiogroup" aria-label="Avatar" className="grid grid-cols-4 gap-2.5">
        {AVATAR_ICONS.map((n) => (
          <button key={n} type="button" role="radio" aria-checked={icon === n} aria-label={n} onClick={() => onIcon(n)}
            className={`press flex h-14 items-center justify-center rounded-[14px] ${icon === n ? '' : 'bg-s2 text-ink2'}`}
            style={icon === n ? { background: color, color: onColor(color) } : undefined}>
            <Icon name={n} size={24} />
          </button>
        ))}
      </div>
    </div>
  )
}
