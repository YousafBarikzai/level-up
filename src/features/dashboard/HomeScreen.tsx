import { useMemo } from 'react'
import { ChevronRight, Flame, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AscentBar, LevelCrest } from '../../components/ui/Progress'
import { Button } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { BossArt } from '../../components/ui/BossArt'
import { usePlayerLook } from '../../components/ui/PlayerParts'
import { CountUp } from '../../components/fx/CountUp'
import { useNovaChatter } from '../../components/fx/Nova'
import { FlightView } from '../command/FlightView'
import { ObjectiveCard } from '../command/ObjectiveCard'
import { HowToPlay, WelcomeAboard } from '../command/Notes'
import { MissionBoard } from '../missions/MissionBoard'
import { QuestCard } from '../quests/QuestCard'
import { CampaignRibbon } from '../campaigns/CampaignRibbon'
import { HpBar } from '../bosses/HpBar'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useQuestViews } from '../../hooks/useQuestViews'
import { useToday } from '../../hooks/useToday'
import { isMilestoneLevel, levelFromXp } from '../../domain/levels'
import { totalXp } from '../../domain/progress'
import { bossProgress } from '../../domain/bosses'
import { currentStreak } from '../../domain/streaks'
import { campaignProgress } from '../../domain/campaigns'
import { currentObjective, nextUnlocks } from '../../domain/objective'

/** The bridge: where the ship is heading, what gets it there, and today's missions. Nothing else. */
export function HomeScreen() {
  const state = useGameStore()
  const { completions, restDays } = state
  const today = useToday()
  const views = useQuestViews()
  const openQuest = useUiStore((s) => s.openQuest)
  const me = usePlayerLook()
  useNovaChatter()

  const info = levelFromXp(totalXp(state))
  const objective = useMemo(() => currentObjective(state), [state])
  const upcoming = useMemo(() => nextUnlocks(state).slice(0, 2), [state])
  const streak = currentStreak(completions, today, restDays)
  const xpToday = completions.filter((c) => c.date === today).reduce((s, c) => s + c.xp, 0)
  const resting = restDays.includes(today) && !xpToday
  const boss = useMemo(() => Object.values(state.bosses).map((b) => ({ b, p: bossProgress(b, state) })).filter((r) => !r.p.defeated).sort((a, b) => a.p.hp - b.p.hp)[0], [state])
  const campaign = Object.values(state.campaigns).filter((c) => !campaignProgress(c, completions).done).sort((a, b) => campaignProgress(b, completions).pct - campaignProgress(a, completions).pct)[0]
  const onBoard = new Set(state.missions?.date === today ? state.missions.items.map((m) => m.ref) : [])
  const others = views.filter((v) => !onBoard.has(v.quest.id) && (v.status === 'available' || completions.some((c) => c.questId === v.quest.id && c.date === today)))
  const newcomer = state.notes.includes('how-to-play')

  return (
    <main className="screen-in scroll-area relative min-h-0 flex-1" style={{ paddingBottom: 'calc(var(--sab) + 104px)' }}>
      <h1 className="sr-only">Command Centre</h1>
      <FlightView objective={objective} level={info.level} mood={resting ? 'sleepy' : undefined} />

      <div className="px-4 sm:px-5">
        <section aria-label="Player" data-xp-target className="relative mt-3 flex items-center gap-3.5">
          <LevelCrest level={info.level} size={54} gold={isMilestoneLevel(info.level)} />
          <div className="min-w-0 flex-1">
            <AscentBar value={info.progress} size="lg" skin={me.xpbar} label={`Level ${info.level}, ${info.xpIntoLevel} of ${info.xpForNext} XP`} sheen />
            <p className="mt-1.5 flex items-center justify-between text-[0.8125rem] text-ink2">
              <span className="num"><span className="font-semibold text-ink"><CountUp value={info.xpIntoLevel} /></span> / {info.xpForNext.toLocaleString('en-GB')} XP{xpToday > 0 && <span className="ml-2 font-semibold text-emerald">+{xpToday} today</span>}</span>
              <span className="flex items-center gap-1"><Flame size={15} aria-hidden="true" className={streak > 0 ? 'text-gold' : 'text-ink3'} style={streak > 0 && xpToday ? { animation: 'flame 0.9s ease-out' } : undefined} /><span className="num font-semibold text-ink">{streak}</span> {resting ? 'resting' : streak === 1 ? 'day' : 'days'}</span>
            </p>
          </div>
        </section>

        {state.notes.includes('welcome-v4') && <WelcomeAboard />}
        {newcomer && <HowToPlay onDone={() => state.dismissNote('how-to-play')} />}
        <div className="mt-4"><ObjectiveCard o={objective} /></div>
        <div className="mt-6"><MissionBoard /></div>

        {others.length > 0 ? (
          <section className="mt-7" aria-label="Your missions">
            <Head title="Your own missions" to="/quests" link={others.length > 3 ? `All ${others.length}` : 'All'} />
            <div className="rows">{others.slice(0, 3).map((v, i) => <QuestCard key={v.quest.id} view={v} highlight={i === 0 && completions.length === 0} />)}</div>
          </section>
        ) : views.length === 0 && (
          <div className="mt-6 flex items-center gap-3"><p className="flex-1 text-ink2">Add a mission of your own and it will lead the board.</p><Button variant="secondary" onClick={() => openQuest()}><Plus size={18} />Add</Button></div>
        )}

        {(boss || campaign) && (
          <section className="mt-7" aria-label="Under way">
            <Head title="Under way" />
            {boss && (
              <Link to={`/bosses/${boss.b.id}`} aria-label={`Fight ${boss.b.name}`} className="press relative flex items-center gap-4 overflow-hidden rounded-[18px] py-3 pl-3 pr-4" style={{ background: `linear-gradient(100deg, ${boss.b.color}38, ${boss.b.color}08 70%)` }}>
                <BossArt art={boss.b.art} color={boss.b.color} size={72} phase={boss.p.phase} />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold leading-tight">{boss.b.name}</span><span className="mb-2 mt-0.5 block text-[0.8125rem] text-ink2">{boss.p.remaining === 1 ? 'One more hit' : `${boss.p.remaining} hits to go`}</span><HpBar hp={boss.p.hp} color={boss.b.color} phases={boss.p.phases} label={`${boss.b.name} health`} /></span>
              </Link>
            )}
            {campaign && <div className={boss ? 'mt-4' : ''}><CampaignRibbon campaign={campaign} /></div>}
          </section>
        )}

        {!newcomer && upcoming.length > 0 && (
          <section className="mt-7" aria-label="Next unlocks">
            <Head title="You unlock next" to="/hangar" link="Hangar" />
            <ul className="rows">{upcoming.map((u) => (
              <li key={u.title}><Link to={u.to} className="press flex min-h-[60px] items-center gap-4 py-2.5">
                <Icon name={u.icon} size={22} className="text-violet-soft" strokeWidth={1.8} />
                <span className="min-w-0 flex-1"><span className="mb-1.5 flex justify-between gap-3 text-[0.875rem]"><span className="font-semibold">{u.title}</span><span className={u.pct >= 1 ? 'font-semibold text-gold' : 'text-ink2'}>{u.detail}</span></span><AscentBar size="sm" value={u.pct} color={u.pct >= 1 ? 'var(--color-gold)' : undefined} label={`${u.title}, ${Math.round(u.pct * 100)} percent`} /></span>
                <ChevronRight size={17} className="text-ink3" />
              </Link></li>))}</ul>
          </section>
        )}
      </div>
    </main>
  )
}

export function Head({ title, to, link }: { title: string; to?: string; link?: string }) {
  return (
    <div className="mb-2 flex min-h-11 items-center justify-between">
      <h2 className="text-[1.0625rem] font-bold">{title}</h2>
      {to && link && <Link to={to} className="press -mr-2 flex h-11 items-center px-2 text-[0.8125rem] font-semibold text-violet-soft">{link}</Link>}
    </div>
  )
}
