import { useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { EmptyState, IconButton, Segmented, SkillTile } from '../../components/ui/primitives'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useToday } from '../../hooks/useToday'
import { formatDayLabel } from '../../domain/dates'
import { StatsView } from '../stats/StatsView'
import type { Completion } from '../../domain/types'

export function ActivityScreen() {
  const completions = useGameStore((s) => s.completions)
  const skills = useGameStore((s) => s.skills)
  const [view, setView] = useState<'stats' | 'log'>('stats')
  const undo = useGameStore((s) => s.undoCompletion)
  const toast = useUiStore((s) => s.pushToast)
  const today = useToday()
  const [target, setTarget] = useState<Completion | null>(null)

  const recent = useMemo(() => [...completions].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 50), [completions])
  const groups = useMemo(() => {
    const m = new Map<string, Completion[]>()
    for (const c of recent) m.set(c.date, [...(m.get(c.date) ?? []), c])
    return [...m.entries()]
  }, [recent])

  return (
    <Screen title="Activity" back>
      <Segmented label="Show" value={view} onChange={setView} options={[{ value: 'stats', label: 'Statistics' }, { value: 'log', label: 'History' }]} />
      {view === 'stats' ? <StatsView today={today} /> : (
      <section className="mt-7" aria-label="History">
        {groups.length === 0 ? (
          <EmptyState icon="Activity" title="No activity yet" body="Complete a mission and it will show up here, newest first." />
        ) : (
          <div className="space-y-5">
            {groups.map(([date, items]) => (
              <div key={date}>
                <p className="mb-2 flex items-center justify-between text-[0.8125rem] font-semibold text-ink2">
                  <span>{formatDayLabel(date, today)}</span>
                  <span className="num text-emerald">+{items.reduce((s, c) => s + c.xp, 0)} XP</span>
                </p>
                <ul className="rows">
                  {items.map((c) => {
                    const s = skills[c.skillIds.find((id) => skills[id]) ?? '']
                    return (
                      <li key={c.id} className="flex items-center gap-3 py-2">
                        <SkillTile icon={s?.icon ?? 'Sparkles'} color={s?.color ?? '#7C5CFF'} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium leading-tight">{c.questTitle}</p>
                          <p className="text-[0.75rem] text-ink3">{new Date(c.completedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}{s ? ` · ${s.name}` : ''}</p>
                        </div>
                        <span className="num font-bold text-emerald">+{c.xp}</span>
                        <IconButton label={`Remove ${c.questTitle} from history`} onClick={() => setTarget(c)}><Trash2 size={18} /></IconButton>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      <ConfirmDialog
        open={!!target} title="Remove this entry?" confirmLabel="Remove"
        body={target ? `“${target.questTitle}” will be removed and you will lose ${target.xp} XP. The mission becomes available again if it was done for the current day or week.` : ''}
        onCancel={() => setTarget(null)}
        onConfirm={() => { if (target) { undo(target.id); toast({ kind: 'info', title: 'Entry removed', subtitle: `−${target.xp} XP` }, 2500) } setTarget(null) }}
      />
    </Screen>
  )
}
