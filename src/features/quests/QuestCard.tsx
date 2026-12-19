import { Check, CalendarDays, Repeat, Diamond } from 'lucide-react'
import { baseXp } from '../../domain/xp'
import { resetLabel } from '../../domain/quests'
import { Icon } from '../../components/ui/Icon'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useQuestToggle } from '../../hooks/useComplete'
import type { QuestView } from '../../hooks/useQuestViews'
import type { Difficulty } from '../../domain/types'

export const DIFF_COLOR: Record<Difficulty, string> = {
  trivial: '#6E7491', easy: '#19D9A2', medium: '#5BA8FF', hard: '#A996FF', epic: '#F5C451',
}
const DIFF_LABEL: Record<Difficulty, string> = { trivial: 'Trivial', easy: 'Easy', medium: 'Medium', hard: 'Hard', epic: 'Epic' }

export function QuestCard({ view, highlight }: { view: QuestView; highlight?: boolean }) {
  const { quest, status, overdue, skills } = view
  const ws = useGameStore((s) => s.profile?.settings.weekStartsOn ?? 1)
  const openQuest = useUiStore((s) => s.openQuest)
  const toggle = useQuestToggle()
  const done = status === 'done'
  const xp = baseXp(quest)
  const first = skills[0]
  const recur =
    quest.recurrence === 'daily' ? { icon: <Repeat size={13} />, label: 'Daily' }
    : quest.recurrence === 'weekly' ? { icon: <CalendarDays size={13} />, label: 'Weekly' }
    : { icon: <Diamond size={12} />, label: 'One-off' }

  return (
    <div
      className="card relative flex items-center gap-1 overflow-hidden pr-3"
      style={highlight ? { animation: 'pulse-hint 1.8s ease-in-out 3' } : undefined}
    >
      {quest.tier === 'main' && <span className="absolute inset-y-0 left-0 w-[3px] bg-gold" />}
      <button
        type="button"
        aria-label={done ? `Undo completion of ${quest.title}` : `Complete ${quest.title}`}
        aria-pressed={done}
        className="press flex h-14 w-14 shrink-0 items-center justify-center"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          toggle(quest.id, done, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
        }}
      >
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors ${
            done ? 'border-emerald bg-emerald text-bg' : 'border-ink3'
          }`}
        >
          {done && (
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" strokeDasharray="24" strokeDashoffset="24" style={{ animation: 'draw 0.25s ease-out forwards' }} />
            </svg>
          )}
          {!done && <Check size={14} className="opacity-0" />}
        </span>
      </button>
      <button
        type="button"
        className="flex min-h-[64px] min-w-0 flex-1 flex-col justify-center gap-1.5 py-2.5 text-left"
        onClick={() => openQuest({ questId: quest.id })}
        aria-label={`Edit quest ${quest.title}`}
      >
        <span className="flex items-baseline gap-2">
          {quest.tier === 'main' && <span className="micro !text-gold">Main</span>}
          <span className={`line-clamp-2 min-w-0 font-semibold leading-snug ${done ? 'text-ink2 line-through decoration-ink3' : ''}`}>{quest.title}</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.75rem] text-ink2">
          {first ? (
            <span className="inline-flex items-center gap-1" style={{ color: first.color }}>
              <Icon name={first.icon} size={13} />
              <span className="max-w-[9ch] truncate">{first.name}</span>
              {skills.length > 1 && <span className="text-ink3">+{skills.length - 1}</span>}
            </span>
          ) : <span className="text-ink3">General</span>}
          <span className="inline-flex items-center gap-1">{recur.icon}{done && quest.recurrence !== 'once' ? resetLabel(quest, ws) : recur.label}</span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: DIFF_COLOR[quest.difficulty] }} />
            {DIFF_LABEL[quest.difficulty]}
          </span>
          {overdue && <span className="font-semibold text-danger">Overdue</span>}
          {!overdue && quest.dueDate && !done && <span className="text-ink3">Due {quest.dueDate.slice(5)}</span>}
        </span>
      </button>
      <span className={`num shrink-0 text-[1.0625rem] font-bold ${done ? 'text-ink3' : 'text-violet-soft'}`}>+{xp}</span>
    </div>
  )
}

