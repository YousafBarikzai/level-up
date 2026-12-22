import { Plus } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useUiStore } from '../../store/useUiStore'

export function Fab() {
  const { pathname } = useLocation()
  const openQuest = useUiStore((s) => s.openQuest)
  const openSkill = useUiStore((s) => s.openSkill)
  const touring = useUiStore((s) => s.tour !== null)
  // only where adding something is the natural next step; other screens carry their own action
  if (touring || !(pathname === '/' || pathname === '/quests' || pathname.startsWith('/skills'))) return null
  const skillMatch = pathname.match(/^\/skills\/(.+)$/)
  const onSkillsList = pathname === '/skills'
  const label = onSkillsList ? 'New skill' : 'New mission'
  return (
    <button
      type="button" aria-label={label}
      onClick={() => (onSkillsList ? openSkill() : openQuest({ skillId: skillMatch?.[1] }))}
      className="press absolute right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-violet text-white shadow-[0_10px_28px_-6px_rgba(124,92,255,0.75)]"
      style={{ bottom: 'calc(var(--nav-h) + var(--sab) + 16px)' }}
    >
      <Plus size={28} strokeWidth={2.5} />
    </button>
  )
}
