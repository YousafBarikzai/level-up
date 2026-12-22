import { useMemo, useState } from 'react'
import { ChevronRight, Lock, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { QuestHub } from '../../components/ui/QuestHub'
import { Button } from '../../components/ui/primitives'
import { BossArt } from '../../components/ui/BossArt'
import { HpBar } from './HpBar'
import { SummonSheet } from './SummonSheet'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { BOSS_TEMPLATES, bossProgress, objectiveText, scaleBoss, weeklyBossTemplate, type BossTemplate } from '../../domain/bosses'
import { weekStart } from '../../domain/dates'
import { useToday } from '../../hooks/useToday'

export function BossesScreen() {
  const s = useGameStore()
  const nav = useNavigate()
  const today = useToday()
  const queue = useUiStore((u) => u.queueCelebrations)
  const [pick, setPick] = useState<BossTemplate | 'custom' | null>(null)
  const rows = useMemo(() => Object.values(s.bosses).map((b) => ({ b, p: bossProgress(b, s) })), [s])
  const active = rows.filter((r) => !r.p.defeated).sort((a, b) => a.p.hp - b.p.hp)
  const beaten = rows.filter((r) => r.p.defeated)
  const week = weekStart(today, s.profile?.settings.weekStartsOn ?? 1)
  const weekly = weeklyBossTemplate(week)
  const weeklyRow = rows.find((r) => r.b.weekly === week)
  const count = (k: string) => beaten.filter((r) => r.b.template === k).length
  const customBeaten = beaten.filter((r) => !r.b.template)

  const acceptWeekly = () => {
    const sc = scaleBoss(weekly, 'hard')
    const id = s.addBoss({ name: weekly.name, description: weekly.description, art: weekly.art, color: weekly.color, objective: sc.objective, xpReward: sc.xpReward, template: weekly.key, difficulty: 'hard', phases: sc.phases, weekly: week })
    nav(`/bosses/${id}`)
    queue([{ type: 'intro', boss: useGameStore.getState().bosses[id] }])
  }

  return (
    <Screen title="Quests" right={<Button className="-mr-1 !h-10 !px-3" onClick={() => setPick('custom')}><Plus size={18} /> Boss</Button>}>
      <QuestHub />
      <section aria-label="Boss of the week" className="relative mt-1 overflow-hidden rounded-[20px]" style={{ background: `linear-gradient(120deg, ${weekly.color}4d, #12162c 65%)` }}>
        <div className="flex items-center gap-2 p-4 pr-2">
          <div className="min-w-0 flex-1">
            <p className="text-[0.8125rem] font-semibold text-gold">Boss of the week</p>
            <h2 className="mt-0.5 text-[1.375rem] font-bold leading-tight">{weekly.name}</h2>
            <p className="mb-3 mt-1 text-[0.875rem] leading-snug text-ink2">{objectiveText(scaleBoss(weekly, 'hard').objective)}. <span className="num font-semibold text-gold">+{scaleBoss(weekly, 'hard').xpReward} XP</span></p>
            {weeklyRow ? <Button variant="secondary" onClick={() => nav(`/bosses/${weeklyRow.b.id}`)}>{weeklyRow.p.defeated ? 'Defeated. View' : `Fight on, ${Math.round(weeklyRow.p.hp * 100)}% left`}</Button> : <Button onClick={acceptWeekly}>Accept</Button>}
          </div>
          <BossArt art={weekly.art} color={weekly.color} size={138} phase={2} />
        </div>
      </section>
      {!weeklyRow && <p className="mt-2 text-[0.8125rem] text-ink3">Once accepted it stays until you beat it, however long that takes.</p>}

      {active.length > 0 && (
        <section aria-label="Active bosses" className="mt-8">
          <h2 className="mb-1 text-[1.0625rem] font-bold">In battle</h2>
          <ul className="rows">
            {active.map(({ b, p }) => (
              <li key={b.id}><Link to={`/bosses/${b.id}`} aria-label={`Fight ${b.name}, ${Math.round(p.hp * 100)} percent health left`} className="press flex items-center gap-4 py-3">
                <BossArt art={b.art} color={b.color} size={76} phase={p.phase} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold leading-tight">{b.name}</span>
                  <span className="mb-2 mt-0.5 block truncate text-[0.8125rem] text-ink2">{p.remaining === 1 ? 'One more hit' : `${p.remaining} hits left`}</span>
                  <HpBar hp={p.hp} color={b.color} phases={p.phases} label={`${b.name} health`} />
                </span><ChevronRight size={18} className="text-ink3" />
              </Link></li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Bestiary" className="mt-8">
        <h2 className="text-[1.0625rem] font-bold">Bestiary</h2>
        <p className="mb-3 text-[0.8125rem] text-ink2">Bosses fall to real effort. Choose one, pick a difficulty and fight with your quests.</p>
        <ul className="grid grid-cols-3 gap-2">
          {BOSS_TEMPLATES.map((t) => {
            const locked = !!t.plus && !s.plusDemo, n = count(t.key)
            return (
              <li key={t.key}><button type="button" onClick={() => (locked ? nav('/plus') : setPick(t))} aria-label={`${t.name}${locked ? ', Plus preview' : n ? `, defeated ${n} ${n === 1 ? 'time' : 'times'}` : ''}`}
                className="press flex h-[150px] w-full flex-col items-center justify-end overflow-hidden rounded-[14px] px-1 pb-2.5" style={{ background: `linear-gradient(180deg, ${t.color}2b, var(--color-s1) 80%)` }}>
                <span className="still flex flex-1 items-center" style={locked ? { filter: 'brightness(.3)' } : undefined}><BossArt art={t.art} color={t.color} size={88} /></span>
                <span className="line-clamp-2 text-center text-[0.75rem] font-semibold leading-tight">{t.name}</span>
                <span className="mt-1 flex h-4 items-center text-[0.6875rem] font-semibold">{locked ? <Lock size={12} className="text-ink3" /> : n ? <span className="num text-gold">Beaten ×{n}</span> : <span className="text-ink3">Not beaten</span>}</span>
              </button></li>
            )
          })}
        </ul>
      </section>

      {beaten.length > 0 && (
        <section aria-label="Defeated bosses" className="mt-8">
          <h2 className="mb-1 text-[1.0625rem] font-bold">Victories</h2>
          <ul className="rows">{[...beaten].reverse().map(({ b }) => (
            <li key={b.id}><Link to={`/bosses/${b.id}`} className="press flex min-h-[60px] items-center gap-3"><span className="still"><BossArt art={b.art} color={b.color} size={44} /></span><span className="min-w-0 flex-1 truncate font-semibold">{b.name}</span><span className="num text-[0.8125rem] font-bold text-gold">+{b.xpReward} XP</span><ChevronRight size={18} className="text-ink3" /></Link></li>
          ))}</ul>
          {customBeaten.length > 0 && <p className="mt-1 text-[0.8125rem] text-ink3">Includes {customBeaten.length} of your own making.</p>}
        </section>
      )}
      {pick && <SummonSheet template={pick === 'custom' ? undefined : pick} onClose={() => setPick(null)} />}
    </Screen>
  )
}
