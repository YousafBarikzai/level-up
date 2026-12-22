import { useGameStore } from '../../store/useGameStore'
import { weeklyHistory, byDate } from '../../domain/stats'
import { addDays, parseLocalDate } from '../../domain/dates'
import { weekCardSvg } from '../../lib/shareCard'
import { ShareSheet, useCardLook } from '../share/ShareSheet'

export function WeekReport({ today, onClose }: { today: string; onClose: () => void }) {
  const s = useGameStore()
  const look = useCardLook()
  const [prev, wk] = weeklyHistory(s, today, 2)
  const map = byDate(s.completions)
  const days = Array.from({ length: 7 }, (_, i) => addDays(wk.start, i))
  const count: Record<string, number> = {}
  for (const c of s.completions) if (c.date >= wk.start) for (const id of c.skillIds) count[id] = (count[id] ?? 0) + 1
  const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0]
  const f = (d: string) => parseLocalDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })
  const name = s.profile?.name ?? 'Player'
  const svg = weekCardSvg({ look, name, range: `${f(days[0])} to ${f(days[6])}`, xp: wk.xp, quests: wk.count, days: wk.days, delta: wk.xp - prev.xp, over: today === days[6], top: top ? s.skills[top]?.name : undefined,
    perDay: days.map((d) => map.get(d)?.xp ?? 0), labels: days.map((d) => parseLocalDate(d).toLocaleDateString('en-GB', { weekday: 'short' })), sample: s.mode === 'showcase' })
  return <ShareSheet svg={svg} title="Weekly report" file="level-up-week.png" onClose={onClose} alt={`Weekly report: ${wk.xp} XP from ${wk.count} missions`} text={`${name}'s week on Level Up: ${wk.xp} XP from ${wk.count} missions.`} />
}
