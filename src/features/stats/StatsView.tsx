import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Share2, SlidersHorizontal } from 'lucide-react'
import { Button, EmptyState, IconButton } from '../../components/ui/primitives'
import { Sheet } from '../../components/ui/Sheet'
import { MilestoneBadge } from '../milestones/MilestoneBadge'
import { GoalSteppers } from '../missions/MissionSettings'
import { Calendar, RankBars, WeeklyXp } from './Charts'
import { WeekReport } from './WeekReport'
import { activityCalendar, DAY_PARTS, goalViews, records, rhythm, topActivities, weeklyHistory } from '../../domain/stats'
import { skillXpMap } from '../../domain/progress'
import { levelFromXp } from '../../domain/levels'
import { MILESTONES, unlockedMilestones } from '../../domain/milestones'
import { addDays, parseLocalDate } from '../../domain/dates'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'

export function StatsView({ today }: { today: string }) {
  const s = useGameStore()
  const openQuest = useUiStore((u) => u.openQuest)
  const [report, setReport] = useState(false)
  const [goals, setGoals] = useState(false)
  const d = useMemo(() => {
    const sx = skillXpMap(s.completions), recentFrom = addDays(today, -27)
    const sx28 = skillXpMap(s.completions.filter((c) => c.date >= recentFrom))
    return { cal: activityCalendar(s, today, 16), weeks: weeklyHistory(s, today, 8), rec: records(s, today), top: topActivities(s.completions), rh: rhythm(s.completions),
      skills: Object.values(s.skills).filter((k) => !k.archived && sx[k.id]).map((k) => ({ key: k.id, label: k.name, value: sx[k.id], note: `Lv ${levelFromXp(sx[k.id]).level}`, color: k.color, gain: sx28[k.id] ?? 0 })).sort((a, b) => b.value - a.value) }
  }, [s, today])
  if (!s.completions.length) return <EmptyState icon="Activity" title="Your story starts with one mission" body="Finish something and this page fills with your calendar, records and progress." action={<Button onClick={() => openQuest()}>Create a mission</Button>} />
  const [prev, now] = d.weeks.slice(-2)
  const delta = now.xp - prev.xp
  const unlocked = unlockedMilestones(s)
  const next = MILESTONES.filter((m) => !unlocked.includes(m.id)).map((m) => { const [c, t] = m.measure(s); return { m, pct: c / t } }).sort((a, b) => b.pct - a.pct).slice(0, 3)
  const recs = [
    ['Best day', `${d.rec.bestDayXp.toLocaleString('en-GB')} XP`, d.rec.bestDay && parseLocalDate(d.rec.bestDay).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })],
    ['Most missions in a day', d.rec.bestDayCount], ['Best week', `${d.rec.bestWeekXp.toLocaleString('en-GB')} XP`],
    ['Longest streak', `${d.rec.longest} days`], ['Active days', d.rec.activeDays], ['Missions completed', s.completions.length.toLocaleString('en-GB')],
    ...(d.rec.biggest ? [['Biggest single mission', `${d.rec.biggest.xp} XP`, d.rec.biggest.questTitle]] : []),
  ] as [string, string | number, string?][]
  return (
    <div className="space-y-9 pt-3">
      <section aria-label="Goals">
        <header className="flex items-center"><h2 className="flex-1 text-[1.0625rem] font-bold">Your goals</h2><IconButton label="Change goals" onClick={() => setGoals(true)}><SlidersHorizontal size={18} /></IconButton></header>
        <ul className="grid grid-cols-3 gap-2">{goalViews(s, today).map((g) => <Ring key={g.key} label={g.label} current={g.current} target={g.target} />)}</ul>
      </section>
      <section aria-label="XP history">
        <h2 className="mb-3 text-[1.0625rem] font-bold">XP by week</h2>
        <WeeklyXp data={d.weeks} goal={s.goals.weeklyXp} />
        <p className="flex items-center gap-1.5 text-[0.875rem] text-ink2">{delta >= 0 ? <ArrowUpRight size={17} className="text-emerald" /> : <ArrowDownRight size={17} />}{delta >= 0 ? `${delta.toLocaleString('en-GB')} XP ahead of last week already.` : `${Math.abs(delta).toLocaleString('en-GB')} XP behind last week, with time left.`}</p>
        <Button variant="secondary" full className="mt-4" onClick={() => setReport(true)}><Share2 size={17} />Share weekly report</Button>
      </section>
      <section aria-label="Activity calendar"><h2 className="mb-2 text-[1.0625rem] font-bold">Last 16 weeks</h2><Calendar weeks={d.cal} today={today} /></section>
      {d.skills.length > 0 && <section aria-label="Skill progression"><h2 className="mb-3 text-[1.0625rem] font-bold">Skills</h2><RankBars unit=" XP" rows={d.skills} />
        {d.skills.some((k) => k.gain) && <p className="mt-3 text-[0.875rem] text-ink2">Growing fastest in the last four weeks: <b className="text-ink">{[...d.skills].sort((a, b) => b.gain - a.gain)[0].label}</b>, +{[...d.skills].sort((a, b) => b.gain - a.gain)[0].gain.toLocaleString('en-GB')} XP.</p>}</section>}
      <section aria-label="Most productive activities"><h2 className="mb-3 text-[1.0625rem] font-bold">What moves you forward</h2><RankBars unit=" XP" rows={d.top.map((t) => ({ key: t.title, label: t.title, value: t.xp, note: `×${t.count}` }))} /></section>
      <section aria-label="Rhythm"><h2 className="mb-1 text-[1.0625rem] font-bold">Your rhythm</h2><p className="mb-3 text-[0.875rem] text-ink2">You do most in the {d.rh.bestPart?.toLowerCase()}, and {d.rh.bestDay} is your strongest day.</p><RankBars rows={DAY_PARTS.map((p, i) => ({ key: p, label: p, value: d.rh.parts[i] }))} unit=" quests" /></section>
      <section aria-label="Records"><h2 className="text-[1.0625rem] font-bold">Records</h2><dl className="rows">{recs.map(([l, v, n]) => <div key={l} className="flex items-baseline justify-between gap-4 py-3"><dt className="shrink-0 text-ink2">{l}</dt><dd className="min-w-0 truncate text-right font-bold">{v}{n && <span className="font-normal text-ink3">, {n}</span>}</dd></div>)}</dl></section>
      {next.length > 0 && <section aria-label="Next milestones"><h2 className="mb-3 text-[1.0625rem] font-bold">Closest milestones</h2><div className="grid grid-cols-3 gap-3">{next.map(({ m }) => <MilestoneBadge key={m.id} def={m} unlocked={false} state={s} />)}</div></section>}
      {report && <WeekReport today={today} onClose={() => setReport(false)} />}
      <Sheet open={goals} onClose={() => setGoals(false)} title="Your goals" footer={<Button size="lg" full onClick={() => setGoals(false)}>Done</Button>}><p className="mb-2 text-ink2">Aim for what fits your life. Missing one costs nothing.</p><GoalSteppers /></Sheet>
    </div>
  )
}

function Ring({ label, current, target }: { label: string; current: number; target: number }) {
  const pct = Math.min(1, current / target), done = pct >= 1
  return (
    <li className="flex flex-col items-center text-center">
      <span className="relative flex h-[84px] w-[84px] items-center justify-center" role="img" aria-label={`${label}: ${current} of ${target}`}>
        <svg viewBox="0 0 84 84" className="absolute inset-0 -rotate-90" aria-hidden="true"><circle cx="42" cy="42" r="37" fill="none" stroke="rgba(255,255,255,.09)" strokeWidth="7" /><circle cx="42" cy="42" r="37" fill="none" stroke={done ? 'var(--color-emerald)' : '#8A75F5'} strokeWidth="7" strokeLinecap="round" pathLength={1} strokeDasharray={`${pct} 2`} strokeOpacity={pct ? 1 : 0} /></svg>
        <span className="text-[1.125rem] font-bold leading-none">{current >= 10000 ? `${Math.round(current / 1000)}k` : current.toLocaleString('en-GB')}<span className="mt-0.5 block text-[0.6875rem] font-medium text-ink3">of {target.toLocaleString('en-GB')}</span></span>
      </span>
      <span className="mt-1.5 text-[0.75rem] font-medium text-ink2">{label}</span>
    </li>
  )
}
