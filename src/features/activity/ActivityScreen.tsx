import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus, Trash2 } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { Card, EmptyState, IconButton, SectionHeader, SkillTile } from '../../components/ui/primitives'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useToday } from '../../hooks/useToday'
import { addDays, formatDayLabel, weekStart } from '../../domain/dates'
import { activeDates } from '../../domain/streaks'
import type { Completion } from '../../domain/types'

export function ActivityScreen() {
  const completions = useGameStore((s) => s.completions)
  const skills = useGameStore((s) => s.skills)
  const ws = useGameStore((s) => s.profile?.settings.weekStartsOn ?? 1)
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

  const thisWeek = weekStart(today, ws)
  const lastWeek = addDays(thisWeek, -7)
  const sum = (from: string, to: string) => completions.filter((c) => c.date >= from && c.date < to).reduce((s, c) => s + c.xp, 0)
  const xpThis = sum(thisWeek, addDays(thisWeek, 7))
  const xpLast = sum(lastWeek, thisWeek)
  const countThis = completions.filter((c) => c.date >= thisWeek).length
  const bySkill: Record<string, number> = {}
  for (const c of completions) if (c.date >= thisWeek) for (const id of c.skillIds) bySkill[id] = (bySkill[id] ?? 0) + 1
  const topId = Object.entries(bySkill).sort((a, b) => b[1] - a[1])[0]?.[0]
  const top = topId ? skills[topId] : undefined
  const delta = xpThis - xpLast
  const days = activeDates(completions)
  const strip = Array.from({ length: 7 }, (_, i) => addDays(thisWeek, i))

  return (
    <Screen title="Activity">
      <section className="card p-4" aria-label="This week">
        <p className="micro">This week</p>
        <div className="mt-2 flex items-end justify-between">
          <div>
            <p className="num text-[1.75rem] font-bold leading-none">{xpThis.toLocaleString()}<span className="ml-1 text-[0.9375rem] text-ink3">XP</span></p>
            <p className="mt-1.5 flex items-center gap-1 text-[0.8125rem] text-ink2">
              {delta > 0 ? <ArrowUpRight size={16} className="text-emerald" /> : delta < 0 ? <ArrowDownRight size={16} className="text-danger" /> : <Minus size={16} />}
              {delta === 0 ? 'Same as last week' : `${Math.abs(delta).toLocaleString()} XP ${delta > 0 ? 'more' : 'less'} than last week`}
            </p>
          </div>
          <div className="text-right text-[0.8125rem] text-ink2">
            <p><span className="num font-bold text-ink">{countThis}</span> quests</p>
            {top && <p className="mt-0.5 max-w-[14ch] truncate" style={{ color: top.color }}>Top: {top.name}</p>}
          </div>
        </div>
        <div className="mt-4 flex justify-between" role="img" aria-label={`Active days this week: ${strip.filter((d) => days.has(d)).length} of 7`}>
          {strip.map((d) => {
            const on = days.has(d)
            const future = d > today
            return (
              <div key={d} className="flex flex-col items-center gap-1.5">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-[0.75rem] font-semibold ${on ? 'bg-emerald text-bg' : d === today ? 'border border-violet-soft text-violet-soft' : future ? 'bg-s2 text-ink3/60' : 'bg-s2 text-ink3'}`}>
                  {new Date(d + 'T00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="mt-7" aria-label="History">
        <SectionHeader title="History" />
        {groups.length === 0 ? (
          <Card><EmptyState icon="Activity" title="No activity yet" body="Complete a quest and it will show up here, newest first." /></Card>
        ) : (
          <div className="space-y-5">
            {groups.map(([date, items]) => (
              <div key={date}>
                <p className="mb-2 flex items-center justify-between text-[0.8125rem] font-semibold text-ink2">
                  <span>{formatDayLabel(date, today)}</span>
                  <span className="num text-emerald">+{items.reduce((s, c) => s + c.xp, 0)} XP</span>
                </p>
                <ul className="card divide-y divide-line">
                  {items.map((c) => {
                    const s = skills[c.skillIds.find((id) => skills[id]) ?? '']
                    return (
                      <li key={c.id} className="flex items-center gap-3 py-2 pl-3 pr-1">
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

      <ConfirmDialog
        open={!!target} title="Remove this entry?" confirmLabel="Remove"
        body={target ? `“${target.questTitle}” will be removed and you will lose ${target.xp} XP. The quest becomes available again if it was done for the current day or week.` : ''}
        onCancel={() => setTarget(null)}
        onConfirm={() => { if (target) { undo(target.id); toast({ kind: 'info', title: 'Entry removed', subtitle: `−${target.xp} XP` }, 2500) } setTarget(null) }}
      />
    </Screen>
  )
}
