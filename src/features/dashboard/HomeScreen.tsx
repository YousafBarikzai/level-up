import { ArrowRight, Flame, Map as MapIcon, Plus, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useMemo } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AscentBar, LevelCrest } from '../../components/ui/Progress'
import { Button } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { BossArt } from '../../components/ui/BossArt'
import { CoinPill, FramedAvatar, Nameplate, usePlayerLook } from '../../components/ui/PlayerParts'
import { Scene } from '../../components/art/Scene'
import { sceneGround } from '../../components/art/scenes'
import { CountUp } from '../../components/fx/CountUp'
import { LiveNova, MyNova, useNovaChatter } from '../../components/fx/Nova'
import { MissionBoard } from '../missions/MissionBoard'
import { QuestCard } from '../quests/QuestCard'
import { CampaignRibbon } from '../campaigns/CampaignRibbon'
import { SkillRing } from '../skills/SkillRing'
import { HpBar } from '../bosses/HpBar'
import { MilestoneBadge } from '../milestones/MilestoneBadge'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useQuestViews } from '../../hooks/useQuestViews'
import { useToday } from '../../hooks/useToday'
import { isMilestoneLevel, levelFromXp } from '../../domain/levels'
import { totalXp, skillXpMap } from '../../domain/progress'
import { bossProgress } from '../../domain/bosses'
import { coinBalance } from '../../domain/coins'
import { currentStreak } from '../../domain/streaks'
import { REGIONS } from '../../domain/map'
import { MILESTONES, unlockedMilestones } from '../../domain/milestones'
import { campaignProgress } from '../../domain/campaigns'
import { treeViews } from '../../domain/trees'

export function HomeScreen() {
  const state = useGameStore()
  const { completions, bosses, quests, restDays } = state
  const today = useToday()
  const views = useQuestViews()
  const openQuest = useUiStore((s) => s.openQuest)
  const openSkill = useUiStore((s) => s.openSkill)
  const me = usePlayerLook()
  useNovaChatter()

  const xpTotal = totalXp(state)
  const info = useMemo(() => levelFromXp(xpTotal), [xpTotal])
  const region = REGIONS.find((r) => r.key === state.mapAt) ?? REGIONS[0]
  const streak = currentStreak(completions, today, restDays)
  const todays = completions.filter((c) => c.date === today)
  const xpToday = todays.reduce((s, c) => s + c.xp, 0)
  const resting = restDays.includes(today)
  const activeBoss = useMemo(() => Object.values(bosses).map((b) => ({ b, p: bossProgress(b, { completions, quests, restDays }) })).filter((r) => !r.p.defeated).sort((a, b) => a.p.hp - b.p.hp)[0], [bosses, completions, quests, restDays])
  const campaign = Object.values(state.campaigns).filter((c) => !campaignProgress(c, completions).done).sort((a, b) => campaignProgress(b, completions).pct - campaignProgress(a, completions).pct)[0]
  const skillXp = useMemo(() => skillXpMap(completions), [completions])
  const skills = Object.values(state.skills).filter((s) => !s.archived).sort((a, b) => a.order - b.order)

  const onBoard = new Set(state.missions?.date === today ? state.missions.items.map((m) => m.ref) : [])
  const others = views.filter((v) => !onBoard.has(v.quest.id) && (v.status === 'available' || completions.some((c) => c.questId === v.quest.id && c.date === today)))
  const shown = others.slice(0, 4)

  const unlocked = unlockedMilestones(state)
  const recent = [...unlocked].sort((a, b) => state.seenMilestones.indexOf(b) - state.seenMilestones.indexOf(a)).slice(0, 3)

  return (
    <main className="screen-in scroll-area relative min-h-0 flex-1" style={{ paddingBottom: 'calc(var(--sab) + 104px)' }}>
      <h1 className="sr-only">Home</h1>
      {/* The world you are in right now */}
      <section aria-label="Your camp" className="relative h-[356px] overflow-hidden" style={{ background: sceneGround(region.key) }}>
        <div className="absolute inset-0"><Scene name={region.key} /></div>
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/55 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-bg to-transparent" />
        <div className="relative flex items-center gap-3 px-4 pt-[calc(var(--sat)+12px)]">
          <Link to="/profile" aria-label="Open your profile" className="press flex min-w-0 flex-1 items-center gap-3">
            <FramedAvatar icon={me.icon} color={me.color} frame={me.frame} emblem={me.emblem} size={48} />
            <span className="flex min-w-0 flex-col items-start">
              <Nameplate plate={me.plate} className="text-[1.0625rem] font-bold leading-tight">{me.name}</Nameplate>
              <span className="num mt-0.5 truncate text-[0.8125rem] font-semibold text-gold">{me.titleOf(info.level)}</span>
            </span>
          </Link>
          <Link to="/shop" aria-label={`Shop, ${coinBalance(state)} coins`} className="press flex min-h-11 items-center"><CoinPill amount={coinBalance(state)} /></Link>
        </div>

        <div className="absolute inset-x-0 bottom-7 flex flex-col items-center">
          <SpeechBubble />
          <LiveNova size={152} mood={resting && !todays.length ? 'sleepy' : undefined} />
        </div>
        <Link to="/map" className="press absolute bottom-6 left-4 flex min-h-11 items-center gap-2 rounded-full bg-black/45 pl-3 pr-4" aria-label={`Adventure map. You are in ${region.name}`}>
          <MapIcon size={18} style={{ color: region.hue }} /><span className="text-[0.8125rem] font-semibold">{region.name}</span>
        </Link>
      </section>

      <div className="px-4 sm:px-5">
        <section aria-label="Player" data-xp-target className="relative -mt-1 flex items-center gap-4">
          <LevelCrest level={info.level} size={62} gold={isMilestoneLevel(info.level)} />
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex items-baseline justify-between text-[0.8125rem]">
              <span className="num font-semibold text-ink"><CountUp value={info.xpIntoLevel} /> <span className="text-ink3">/ {info.xpForNext.toLocaleString('en-GB')} XP</span></span>
              <span className="num text-ink3"><span className="font-semibold text-violet-soft">{info.xpRemaining.toLocaleString('en-GB')}</span> to Lv {info.level + 1}</span>
            </div>
            <AscentBar value={info.progress} size="lg" skin={me.xpbar} label={`Level ${info.level}, ${info.xpIntoLevel} of ${info.xpForNext} XP`} sheen />
            <p className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-ink2">
              <Flame size={15} aria-hidden="true" className={streak > 0 ? 'text-gold' : 'text-ink3'} style={streak > 0 && todays.length ? { animation: 'flame 0.9s ease-out' } : undefined} />
              <span className="num font-semibold text-ink">{streak}</span> day streak
              {xpToday > 0 && <><span className="text-ink3">·</span><span className="num font-semibold text-emerald">+{xpToday}</span> today</>}
              {resting && !todays.length && <><span className="text-ink3">·</span> resting</>}
            </p>
          </div>
        </section>

        {state.notes.includes('welcome-v3') && <Welcome />}

        <div className="mt-6"><MissionBoard /></div>

        {(shown.length > 0 || views.length === 0) && (
          <section className="mt-7" aria-label="Today's quests">
            <Head title="Also on your list" to="/quests" link={others.length > shown.length ? `All ${others.length}` : 'All quests'} />
            {shown.length ? <div className="rows">{shown.map((v, i) => <QuestCard key={v.quest.id} view={v} highlight={i === 0 && completions.length === 0} />)}</div> : (
              <div className="flex items-center gap-3 py-2">
                <p className="flex-1 text-ink2">Add quests of your own and they will lead the board.</p>
                <Button variant="secondary" onClick={() => openQuest()}><Plus size={18} />Add</Button>
              </div>
            )}
          </section>
        )}

        <section className="mt-8" aria-label="Campaign">
          <Head title="Campaign" to="/campaigns" link={campaign ? 'All' : undefined} />
          {campaign ? <CampaignRibbon campaign={campaign} /> : (
            <Link to="/campaigns" className="press flex items-center gap-4 py-1">
              <svg viewBox="0 0 90 40" className="h-10 w-[90px] shrink-0" aria-hidden="true"><path d="M8 28 L32 12 L58 26 L82 10" stroke="var(--color-violet-soft)" strokeWidth="2.5" fill="none" strokeDasharray="4 5" />{[[8, 28], [32, 12], [58, 26], [82, 10]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r="6" fill={i ? 'var(--color-s2)' : 'var(--color-gold)'} stroke={i ? 'var(--color-violet-soft)' : 'var(--color-gold)'} strokeWidth="2" />)}</svg>
              <span className="flex-1 text-ink2"><span className="block font-semibold text-ink">Begin a campaign</span>Turn a big goal into a chain of steps.</span><ArrowRight size={18} className="text-ink3" />
            </Link>
          )}
        </section>

        {activeBoss && (
          <section className="mt-8" aria-label="Boss battle">
            <Head title="Boss battle" to="/bosses" link="All bosses" />
            <Link to={`/bosses/${activeBoss.b.id}`} aria-label={`Fight ${activeBoss.b.name}`} className="press relative flex items-center gap-4 overflow-hidden rounded-[18px] py-3 pl-3 pr-4" style={{ background: `linear-gradient(100deg, ${activeBoss.b.color}38, ${activeBoss.b.color}08 70%)` }}>
              <BossArt art={activeBoss.b.art} color={activeBoss.b.color} size={78} phase={activeBoss.p.phase} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold leading-tight">{activeBoss.b.name}</p>
                <p className="mb-2 mt-0.5 text-[0.8125rem] text-ink2">{activeBoss.p.remaining === 1 ? 'One more hit' : `${activeBoss.p.remaining} hits to go`}</p>
                <HpBar hp={activeBoss.p.hp} color={activeBoss.b.color} phases={activeBoss.p.phases} label={`${activeBoss.b.name} health`} />
              </div>
            </Link>
          </section>
        )}

        <section className="mt-8" aria-label="Skills">
          <Head title="Skills" to="/skills" link="All skills" />
          <div className="hscroll scroll-px-4 -mx-4 flex gap-5 px-4 pb-1">
            {skills.map((s) => <SkillRing key={s.id} skill={s} xp={skillXp[s.id] ?? 0} ready={state.trees[s.id] ? treeViews(state.trees[s.id], s.id, completions).filter((n) => n.state === 'ready' && n.goal.type !== 'check').length : 0} />)}
            <button type="button" onClick={() => openSkill()} className="press flex w-[72px] shrink-0 flex-col items-center gap-2 text-ink2">
              <span className="flex h-[68px] w-[68px] items-center justify-center rounded-full border border-dashed border-line-strong"><Plus size={22} /></span><span className="text-[0.75rem] font-medium">Add skill</span>
            </button>
          </div>
        </section>

        {recent.length > 0 && (
          <section className="mt-8" aria-label="Milestones">
            <Head title="Recent milestones" to="/profile" link="All" />
            <div className="grid grid-cols-3 gap-3">{recent.map((id) => <MilestoneBadge key={id} def={MILESTONES.find((m) => m.id === id)!} unlocked state={state} />)}</div>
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

function SpeechBubble() {
  const nova = useUiStore((s) => s.nova)
  return (
    <div className="flex h-[58px] items-end justify-center px-8" aria-live="polite">
      <AnimatePresence mode="wait">
        {nova.line && (
          <motion.p key={nova.key} initial={{ opacity: 0, y: 8, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }}
            className="relative max-w-[250px] rounded-[14px] bg-[#F4F5FF] px-3.5 py-2 text-center text-[0.8125rem] font-semibold leading-snug text-[#1a1d33]">
            {nova.line}<span className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-[#F4F5FF]" />
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Shown once after the upgrade. */
function Welcome() {
  const dismiss = useGameStore((s) => s.dismissNote)
  const nav = useNavigate()
  const items = useGameStore((s) => s.fresh.length)
  return (
    <section aria-label="What's new" className="facet mt-6" style={{ ['--facet-line' as string]: 'var(--color-gold)' }}>
      <div className="flex items-start gap-2 py-4 pl-4 pr-2">
        <MyNova size={64} mood="love" />
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="font-bold">Welcome to Odyssey</h2>
          <p className="mt-1 text-[0.8125rem] leading-snug text-ink2">Everything you built is still here{items ? `, and your past effort already earned you ${items} ${items === 1 ? 'item' : 'items'}` : ''}. There is a map to explore, skill trees to grow and a wardrobe to raid.</p>
          <div className="mt-3 flex gap-2">
            <Button className="whitespace-nowrap !px-3.5" onClick={() => { dismiss('welcome-v3'); nav('/map') }}><Icon name="Map" size={16} />See the map</Button>
            {items > 0 && <Button variant="secondary" className="whitespace-nowrap !px-3.5" onClick={() => { dismiss('welcome-v3'); nav('/inventory') }}>My items</Button>}
          </div>
        </div>
        <button type="button" aria-label="Dismiss" onClick={() => dismiss('welcome-v3')} className="press flex h-11 w-11 shrink-0 items-center justify-center text-ink3"><X size={18} /></button>
      </div>
    </section>
  )
}
