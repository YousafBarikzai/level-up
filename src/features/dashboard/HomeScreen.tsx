import { Flame, Swords, Zap, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { Screen } from '../../components/ui/Screen'
import { Avatar } from '../../components/ui/Avatar'
import { AscentBar, LevelCrest } from '../../components/ui/Progress'
import { Button, EmptyState, SectionHeader, StatTile } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { CountUp } from '../../components/fx/CountUp'
import { QuestCard } from '../quests/QuestCard'
import { SkillCard } from '../skills/SkillCard'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useQuestViews } from '../../hooks/useQuestViews'
import { useToday } from '../../hooks/useToday'
import { isMilestoneLevel, levelFromXp, rankForLevel } from '../../domain/levels'
import { totalXp, skillXpMap } from '../../domain/progress'
import { bossProgress } from '../../domain/bosses'
import { NovaCompanion } from '../../components/fx/Nova'
import { BossArt } from '../../components/ui/BossArt'
import { HpBar } from '../bosses/BossCard'
import { currentStreak } from '../../domain/streaks'
import { MILESTONES, unlockedMilestones } from '../../domain/milestones'
import { MilestoneBadge } from '../milestones/MilestoneBadge'

export function HomeScreen() {
  const profile = useGameStore((s) => s.profile)!
  const completions = useGameStore((s) => s.completions)
  const skillsMap = useGameStore((s) => s.skills)
  const seen = useGameStore((s) => s.seenMilestones)
  const state = useGameStore()
  const today = useToday()
  const views = useQuestViews()
  const openQuest = useUiStore((s) => s.openQuest)
  const openSkill = useUiStore((s) => s.openSkill)

  const bosses = useGameStore((s) => s.bosses)
  const quests = useGameStore((s) => s.quests)
  const xpTotal = totalXp(state)
  const info = useMemo(() => levelFromXp(xpTotal), [xpTotal])
  const activeBoss = useMemo(() => Object.values(bosses).map((b) => ({ b, p: bossProgress(b, { completions, quests }) })).filter((r) => !r.p.defeated).sort((a, b) => a.p.hp - b.p.hp)[0], [bosses, completions, quests])
  const streak = useMemo(() => currentStreak(completions, today), [completions, today])
  const doneToday = completions.some((c) => c.date === today)
  const xpToday = completions.filter((c) => c.date === today).reduce((s, c) => s + c.xp, 0)
  const skillXp = useMemo(() => skillXpMap(completions), [completions])
  const skills = Object.values(skillsMap).filter((s) => !s.archived).sort((a, b) => a.order - b.order)

  const todays = views.filter((v) => {
    if (v.status === 'available') return true
    const last = [...completions].reverse().find((c) => c.questId === v.quest.id)
    return last?.date === today
  })
  const availableCount = todays.filter((v) => v.status === 'available').length
  const doneCount = todays.length - availableCount
  const shown = todays.slice(0, 5)

  const unlocked = unlockedMilestones(state)
  const recent = [...unlocked].sort((a, b) => seen.indexOf(b) - seen.indexOf(a)).slice(0, 3)
  const next = MILESTONES.find((m) => !unlocked.includes(m.id))

  return (
    <Screen title="Level Up" right={<span className="num text-[0.8125rem] font-semibold text-ink3">{new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>}>
      {/* Player card */}
      <section className="card relative overflow-hidden p-4" aria-label="Player" data-xp-target>
        <div className="flex items-center gap-3.5">
          <Avatar icon={profile.avatarIcon} color={profile.avatarColor} size={52} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[1.0625rem] font-semibold leading-tight">{profile.name}</p>
            <p className="micro mt-1 !text-gold">{rankForLevel(info.level)}</p>
          </div>
          <LevelCrest level={info.level} size={64} gold={isMilestoneLevel(info.level)} />
        </div>
        <div className="mt-4">
          <AscentBar value={info.progress} size="lg" label={`Level ${info.level}, ${info.xpIntoLevel} of ${info.xpForNext} XP`} sheen />
          <div className="mt-2 flex items-center justify-between text-[0.8125rem]">
            <span className="num text-ink2"><CountUp value={info.xpIntoLevel} /> / {info.xpForNext.toLocaleString()} XP</span>
            <span className="text-ink3"><span className="num font-semibold text-violet-soft">{info.xpRemaining.toLocaleString()}</span> to Lv {info.level + 1}</span>
          </div>
        </div>
      </section>

      <div className="mt-1"><NovaCompanion /></div>

      <div className="mt-1 grid grid-cols-3 gap-3">
        <StatTile
          icon={<Flame size={20} style={streak > 0 && doneToday ? { animation: 'flame 0.9s ease-out' } : undefined} />}
          tint={streak > 0 ? (doneToday ? 'var(--color-gold)' : 'var(--color-emerald)') : 'var(--color-ink3)'}
          value={streak} label={streak === 1 ? 'day streak' : 'day streak'}
        />
        <StatTile icon={<Swords size={20} />} value={<>{doneCount}<span className="text-ink3">/{todays.length}</span></>} label="quests today" />
        <StatTile icon={<Zap size={20} />} tint="var(--color-emerald)" value={<CountUp value={xpToday} />} label="XP today" />
      </div>

      {/* Today's quests */}
      <section className="mt-7" aria-label="Today's quests">
        <SectionHeader
          title={`Today's quests${availableCount ? ` · ${availableCount} left` : ''}`}
          action={todays.length > 0 ? <Link to="/quests" className="press -mr-2 flex h-11 items-center px-2 text-[0.8125rem] font-semibold text-violet-soft">See all</Link> : undefined}
        />
        {shown.length === 0 ? (
          <div className="card">
            <EmptyState icon="Swords" title="No quests yet" body="Quests are the real-life tasks that earn you XP."
              action={<Button onClick={() => openQuest()}><Plus size={18} /> Create a quest</Button>} />
          </div>
        ) : (
          <div className="space-y-2.5">
            {shown.map((v, i) => <QuestCard key={v.quest.id} view={v} highlight={i === 0 && completions.length === 0 && v.status === 'available'} />)}
            {todays.length > 5 && <Link to="/quests" className="press block py-2 text-center text-[0.8125rem] font-semibold text-violet-soft">+{todays.length - 5} more</Link>}
            {availableCount === 0 && todays.length > 0 && (
              <p className="pt-1 text-center text-[0.8125rem] text-emerald">All done for today. Nice work.</p>
            )}
          </div>
        )}
      </section>

      {activeBoss && (
        <section className="mt-7" aria-label="Boss battle">
          <SectionHeader title="Boss battle" action={<Link to="/bosses" className="press -mr-2 flex h-11 items-center px-2 text-[0.8125rem] font-semibold text-violet-soft">All bosses</Link>} />
          <Link to="/bosses" className="card press flex items-center gap-3 p-3.5" style={{ background: `radial-gradient(90% 140% at 8% 20%, ${activeBoss.b.color}22, transparent 62%), var(--color-s1)` }}>
            <BossArt art={activeBoss.b.art} color={activeBoss.b.color} size={64} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold leading-tight">{activeBoss.b.name}</p>
              <div className="mb-1.5 mt-1 flex justify-between text-[0.8125rem]"><span className="num font-semibold text-[#FF8E99]">HP {Math.round(activeBoss.p.hp * 100)}%</span><span className="num text-ink3">{activeBoss.p.label}</span></div>
              <HpBar hp={activeBoss.p.hp} color={activeBoss.b.color} label={`${activeBoss.b.name} health`} />
            </div>
          </Link>
        </section>
      )}

      {/* Skills overview */}
      <section className="mt-7" aria-label="Skills">
        <SectionHeader title="Skills" action={<Link to="/skills" className="press -mr-2 flex h-11 items-center px-2 text-[0.8125rem] font-semibold text-violet-soft">See all</Link>} />
        <div className="hscroll scroll-px-4 -mx-4 flex gap-3 px-4 pb-1">
          {skills.map((s) => <SkillCard key={s.id} skill={s} xp={skillXp[s.id] ?? 0} compact />)}
          <button
            type="button" onClick={() => openSkill()}
            className="press flex w-[148px] shrink-0 snap-start flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-line-strong p-3.5 text-ink2"
          >
            <Plus size={22} /><span className="text-[0.8125rem] font-semibold">Add skill</span>
          </button>
        </div>
      </section>

      {/* Achievements */}
      <section className="mt-7" aria-label="Milestones">
        <SectionHeader title="Recent milestones" action={<Link to="/profile" className="press -mr-2 flex h-11 items-center px-2 text-[0.8125rem] font-semibold text-violet-soft">All</Link>} />
        {recent.length > 0 ? (
          <div className="grid grid-cols-3 gap-3">
            {recent.map((id) => <MilestoneBadge key={id} def={MILESTONES.find((m) => m.id === id)!} unlocked state={state} />)}
          </div>
        ) : next ? (
          <div className="card flex items-center gap-3 p-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-s2 text-ink3"><Icon name={next.icon} size={22} /></div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">{next.title}</p>
              <p className="text-[0.8125rem] text-ink3">{next.description}</p>
            </div>
          </div>
        ) : null}
      </section>
    </Screen>
  )
}
