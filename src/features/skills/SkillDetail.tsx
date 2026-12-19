import { useParams } from 'react-router-dom'
import { useMemo } from 'react'
import { Check, Pencil, Plus } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { AscentBar, LevelCrest } from '../../components/ui/Progress'
import { Button, EmptyState, IconButton, SectionHeader, SkillTile, StatTile } from '../../components/ui/primitives'
import { QuestCard } from '../quests/QuestCard'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useQuestViews } from '../../hooks/useQuestViews'
import { levelFromXp, xpToReach } from '../../domain/levels'
import { skillXpMap } from '../../domain/progress'
import { useToday } from '../../hooks/useToday'
import { weekStart } from '../../domain/dates'
import { Zap, Swords, CalendarDays } from 'lucide-react'

const PATH_NODES = [5, 10, 15, 25, 50]

export function SkillDetail() {
  const { id = '' } = useParams()
  const skill = useGameStore((s) => s.skills[id])
  const completions = useGameStore((s) => s.completions)
  const ws = useGameStore((s) => s.profile?.settings.weekStartsOn ?? 1)
  const openSkill = useUiStore((s) => s.openSkill)
  const openQuest = useUiStore((s) => s.openQuest)
  const views = useQuestViews().filter((v) => v.quest.skillIds.includes(id))
  const today = useToday()
  const mine = useMemo(() => completions.filter((c) => c.skillIds.includes(id)), [completions, id])
  const xp = skillXpMap(completions)[id] ?? 0
  const info = levelFromXp(xp)
  const weekCount = mine.filter((c) => c.date >= weekStart(today, ws)).length

  if (!skill) {
    return (
      <Screen title="Skill" back>
        <div className="card mt-2"><EmptyState icon="Hexagon" title="Skill not found" body="It may have been deleted." /></div>
      </Screen>
    )
  }

  return (
    <Screen title={skill.name} back glow={skill.color}
      right={<IconButton label={`Edit ${skill.name}`} onClick={() => openSkill(skill.id)}><Pencil size={20} /></IconButton>}>
      <section className="card p-4">
        <div className="flex items-center gap-4">
          <SkillTile icon={skill.icon} color={skill.color} size={56} />
          <div className="min-w-0 flex-1">
            <p className="micro">{skill.category}</p>
            <p className="num mt-0.5 text-[1.5rem] font-bold leading-tight" style={{ color: skill.color }}>Level {info.level}</p>
          </div>
          <LevelCrest level={info.level} size={56} />
        </div>
        <div className="mt-4">
          <AscentBar value={info.progress} size="lg" color={skill.color} label={`${skill.name} level ${info.level}`} />
          <div className="mt-2 flex justify-between text-[0.8125rem]">
            <span className="num text-ink2">{info.xpIntoLevel.toLocaleString()} / {info.xpForNext.toLocaleString()} XP</span>
            <span className="text-ink3"><span className="num font-semibold" style={{ color: skill.color }}>{info.xpRemaining.toLocaleString()}</span> to Lv {info.level + 1}</span>
          </div>
        </div>
      </section>

      <div className="mt-3 grid grid-cols-3 gap-3">
        <StatTile icon={<Zap size={20} />} tint={skill.color} value={xp.toLocaleString()} label="total XP" />
        <StatTile icon={<Swords size={20} />} tint={skill.color} value={mine.length} label="completions" />
        <StatTile icon={<CalendarDays size={20} />} tint={skill.color} value={weekCount} label="this week" />
      </div>

      {/* Path: slot for future skill trees */}
      <section className="mt-7" aria-label="Path">
        <SectionHeader title="Path" />
        <ol className="card relative space-y-0 p-4">
          {PATH_NODES.map((lvl, i) => {
            const reached = info.level >= lvl
            const isNext = !reached && (i === 0 || info.level >= PATH_NODES[i - 1])
            return (
              <li key={lvl} className="relative flex items-center gap-3.5 py-2.5">
                {i < PATH_NODES.length - 1 && (
                  <span className="absolute left-[13px] top-[34px] h-[calc(100%-8px)] w-0.5" style={{ background: info.level >= PATH_NODES[i + 1] || (reached && info.level > lvl) ? skill.color : 'rgba(255,255,255,0.08)' }} />
                )}
                <span
                  className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2"
                  style={reached ? { background: skill.color, borderColor: skill.color, color: '#0A0D18' } : { borderColor: isNext ? skill.color : 'rgba(255,255,255,0.15)', color: skill.color }}
                >
                  {reached ? <Check size={15} strokeWidth={3.5} /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold ${reached ? '' : 'text-ink2'}`}>Level {lvl}</p>
                  <p className="text-[0.75rem] text-ink3">{reached ? 'Reached' : `${(xpToReach(lvl) - xp).toLocaleString()} XP to go`}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="mt-7" aria-label="Quests">
        <SectionHeader title={`Quests · ${views.length}`}
          action={<button type="button" onClick={() => openQuest({ skillId: id })} className="press -mr-2 flex h-11 items-center gap-1 px-2 text-[0.8125rem] font-semibold text-violet-soft"><Plus size={16} /> Add</button>} />
        {views.length === 0 ? (
          <div className="card"><EmptyState icon="Swords" title="No quests for this skill" body="Add a quest to start earning XP here."
            action={<Button onClick={() => openQuest({ skillId: id })}><Plus size={18} /> Add quest</Button>} /></div>
        ) : (
          <div className="space-y-2.5">{views.map((v) => <QuestCard key={v.quest.id} view={v} />)}</div>
        )}
      </section>

      {mine.length > 0 && (
        <section className="mt-7" aria-label="Recent completions">
          <SectionHeader title="Recent" />
          <ul className="card divide-y divide-line">
            {[...mine].reverse().slice(0, 5).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0"><p className="truncate font-medium">{c.questTitle}</p><p className="text-[0.75rem] text-ink3">{c.date}</p></div>
                <span className="num font-bold text-emerald">+{c.xp}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Screen>
  )
}
