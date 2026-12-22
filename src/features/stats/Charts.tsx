import { useState } from 'react'
import type { DayCell, WeekPoint } from '../../domain/stats'
import { parseLocalDate, addDays } from '../../domain/dates'

const short = (d: string) => parseLocalDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const long = (d: string) => parseLocalDate(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
/** Violet, light to dark reversed for a dark surface: brighter means more. */
const RAMP = ['#1A2040', '#3A3188', '#5B49C9', '#8A75F5', '#C9BEFF']

/** Sixteen weeks of days. Tap or arrow to a day to read it. */
export function Calendar({ weeks, today }: { weeks: DayCell[][]; today: string }) {
  const cells = weeks.flat().filter((c) => !c.future)
  const [at, setAt] = useState(today)
  const c = cells.find((x) => x.date === at) ?? cells[cells.length - 1]
  const S = 20, G = 3
  const w = weeks.length * (S + G) - G
  const months = weeks.map((wk, i) => ({ i, m: parseLocalDate(wk[0].date).getMonth() })).filter((x, i, a) => i === 0 ? false : a[i - 1].m !== x.m)
  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (!step) return
    const n = addDays(c.date, step)
    if (cells.some((x) => x.date === n)) { e.preventDefault(); setAt(n) }
  }
  return (
    <div>
      <p className="mb-2 text-[0.8125rem] text-ink2" aria-live="polite"><span className="font-semibold text-ink">{long(c.date)}</span>{'  '}{c.count ? <><span className="num">{c.count}</span> {c.count === 1 ? 'mission' : 'missions'}, <span className="num">{c.xp}</span> XP</> : c.rest ? 'Rest day' : 'Nothing logged'}</p>
      <svg viewBox={`0 0 ${w} ${7 * (S + G) + 14}`} className="w-full touch-manipulation outline-offset-4" role="application" aria-label="Activity calendar. Use arrow keys to move between days." tabIndex={0} onKeyDown={onKey}
        onPointerMove={(e) => { const d = (e.target as Element).getAttribute('data-d'); if (d) setAt(d) }} onPointerDown={(e) => { const d = (e.target as Element).getAttribute('data-d'); if (d) setAt(d) }}>
        {months.map((m) => <text key={m.i} x={m.i * (S + G)} y="10" fontSize="10" fill="var(--color-ink3)">{parseLocalDate(weeks[m.i][0].date).toLocaleDateString('en-GB', { month: 'short' })}</text>)}
        {weeks.map((wk, x) => wk.map((d, y) => d.future ? null : (
          <g key={d.date}>
            <rect data-d={d.date} x={x * (S + G)} y={14 + y * (S + G)} width={S} height={S} rx="4" fill={RAMP[d.level]} stroke={d.date === c.date ? '#fff' : 'none'} strokeWidth="2" />
            {d.rest && !d.count && <circle pointerEvents="none" cx={x * (S + G) + S / 2} cy={14 + y * (S + G) + S / 2} r="2.5" fill="#8A91AE" />}
          </g>
        )))}
      </svg>
      <p className="mt-2 flex items-center justify-end gap-1.5 text-[0.75rem] text-ink3"><span className="mr-auto flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-ink3" />Rest day</span>Less{RAMP.map((r) => <span key={r} className="h-3 w-3 rounded-[3px]" style={{ background: r }} />)}More</p>
    </div>
  )
}

/** XP per week. One series, so no legend; the reading above the bars follows the finger. */
export function WeeklyXp({ data, goal }: { data: WeekPoint[]; goal: number }) {
  const [at, setAt] = useState(data.length - 1)
  const [table, setTable] = useState(false)
  const p = data[at]
  const W = 340, H = 150, max = Math.max(goal, ...data.map((d) => d.xp), 1) * 1.08
  const slot = W / data.length, bw = Math.min(24, slot - 6)
  const y = (v: number) => H - (v / max) * H
  if (table) return (
    <div>
      <table className="w-full text-[0.8125rem]"><thead><tr className="text-left text-ink3"><th className="py-1.5 font-medium">Week of</th><th className="text-right font-medium">XP</th><th className="text-right font-medium">Missions</th><th className="text-right font-medium">Days</th></tr></thead>
        <tbody className="tabular">{[...data].reverse().map((d) => <tr key={d.start} className="border-t border-line"><td className="py-1.5">{short(d.start)}</td><td className="text-right">{d.xp.toLocaleString('en-GB')}</td><td className="text-right">{d.count}</td><td className="text-right">{d.days}</td></tr>)}</tbody></table>
      <Toggle onClick={() => setTable(false)}>Show as chart</Toggle>
    </div>
  )
  return (
    <div>
      <p className="mb-2 flex items-baseline gap-2" aria-live="polite"><span className="text-[1.5rem] font-bold leading-none">{p.xp.toLocaleString('en-GB')} XP</span><span className="text-[0.8125rem] text-ink2">{at === data.length - 1 ? 'this week' : `week of ${short(p.start)}`}, {p.count} {p.count === 1 ? 'mission' : 'missions'}</span></p>
      <svg viewBox={`0 -8 ${W} ${H + 28}`} className="w-full" role="group" aria-label="XP per week">
        <line x1="0" x2={W} y1={H} y2={H} stroke="rgba(255,255,255,.16)" />
        {data.map((d, i) => { const h = Math.max(d.xp ? 3 : 0, H - y(d.xp)), x = i * slot + (slot - bw) / 2, r = Math.min(4, h); return (
          <g key={d.start} role="button" tabIndex={0} aria-label={`Week of ${short(d.start)}: ${d.xp} XP, ${d.count} missions`} aria-pressed={i === at} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)} onFocus={() => setAt(i)} className="outline-none">
            <rect x={i * slot} y="-8" width={slot} height={H + 28} fill="transparent" />
            {h > 0 && <path d={`M${x} ${H} V${H - h + r} Q${x} ${H - h} ${x + r} ${H - h} H${x + bw - r} Q${x + bw} ${H - h} ${x + bw} ${H - h + r} V${H} Z`} fill={i === at ? '#A996FF' : '#5B49C9'} />}
            {(i === 0 || i === data.length - 1 || i === at) && <text x={i === 0 ? 0 : i === data.length - 1 ? W : i * slot + slot / 2} y={H + 15} fontSize="11" textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} fill={i === at ? 'var(--color-ink)' : 'var(--color-ink3)'}>{i === data.length - 1 ? 'Now' : (i === 0 && at === 1) || (at === data.length - 2 && i === data.length - 1) ? '' : short(d.start)}</text>}
          </g>) })}
        <line x1="0" x2={W} y1={y(goal)} y2={y(goal)} stroke="#F5C451" strokeOpacity=".8" strokeDasharray="4 4" /><text x={W} y={y(goal) - 5} textAnchor="end" fontSize="11" fill="var(--color-ink2)" stroke="var(--color-bg)" strokeWidth="4" paintOrder="stroke">Goal {goal.toLocaleString('en-GB')}</text>
      </svg>
      <Toggle onClick={() => setTable(true)}>Show as table</Toggle>
    </div>
  )
}
const Toggle = ({ children, onClick }: { children: string; onClick: () => void }) => <button type="button" onClick={onClick} className="press -ml-2 mt-1 flex h-11 items-center px-2 text-[0.8125rem] font-semibold text-violet-soft">{children}</button>

/** Ranked bars with the value at the end of each row. */
export function RankBars({ rows, unit = '' }: { rows: { key: string; label: string; value: number; note?: string; color?: string }[]; unit?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <p className="mb-1 flex justify-between gap-3 text-[0.875rem]"><span className="min-w-0 truncate font-medium">{r.label}{r.note && <span className="text-ink3"> {r.note}</span>}</span><span className="tabular shrink-0 text-ink2">{r.value.toLocaleString('en-GB')}{unit}</span></p>
          <div className="h-2"><div className="h-full rounded-r-[4px]" style={{ width: `${Math.max(1.5, (r.value / max) * 100)}%`, background: r.color ?? '#8A75F5' }} /></div>
        </li>
      ))}
    </ul>
  )
}
