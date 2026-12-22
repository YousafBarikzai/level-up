import { useParams } from 'react-router-dom'
import { useMemo } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { SkillTreeView } from './SkillTreeView'
import { SkillEmblem } from '../../components/ui/SkillEmblem'
import { SKILL_MILESTONES, masteryFor, journeyName } from '../../domain/skillpath'
import { Screen } from '../../components/ui/Screen'
import { AscentBar } from '../../components/ui/Progress'
import { Button, EmptyState, IconButton, SectionHeader } from '../../components/ui/primitives'
import { QuestCard } from '../quests/QuestCard'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useQuestViews } from '../../hooks/useQuestViews'
import { levelFromXp } from '../../domain/levels'
import { skillXpMap } from '../../domain/progress'
import { useToday } from '../../hooks/useToday'
import { weekStart } from '../../domain/dates'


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
      <section aria-label="Level" className="flex items-center gap-4 pt-1">
        <SkillEmblem icon={skill.icon} color={skill.color} level={info.level} size={84} />
        <div className="min-w-0 flex-1">
          <p className="num text-[1.5rem] font-bold leading-tight" style={{ color: skill.color }}>Level {info.level}</p>
          <p className="mb-2 text-[0.8125rem] text-ink2">{masteryFor(info.level).name} · {journeyName(skill)}</p>
          <AscentBar value={info.progress} size="lg" color={skill.color} label={`${skill.name} level ${info.level}`} />
          <p className="num mt-1.5 text-[0.8125rem] text-ink3">{info.xpRemaining.toLocaleString('en-GB')} XP to level {info.level + 1}</p>
        </div>
      </section>
      <dl className="mt-5 grid grid-cols-3 divide-x divide-line text-center">
        {[[xp.toLocaleString('en-GB'), 'total XP'], [mine.length, 'sessions'], [weekCount, 'this week']].map(([v, l]) => <div key={l} className="flex flex-col-reverse"><dt className="text-[0.75rem] text-ink3">{l}</dt><dd className="num text-[1.125rem] font-bold">{v}</dd></div>)}
      </dl>

      <SkillTreeView key={skill.id} skill={skill} />

      <section className="mt-8" aria-label="Mastery">
        <h2 className="mb-2 text-[1.0625rem] font-bold">Mastery badges</h2>
        <ol className="flex justify-between">
          {SKILL_MILESTONES.map((m) => {
            const reached = info.level >= m.level
            return (
              <li key={m.level} className="flex w-[19%] flex-col items-center text-center">
                <svg viewBox="0 0 60 60" className="h-12 w-12" role="img" aria-label={`${m.title}, level ${m.level}, ${reached ? 'earned' : 'not earned yet'}`}>
                  <path d="M30 3 L54 17 V43 L30 57 L6 43 V17 Z" fill={reached ? skill.color : 'var(--color-s1)'} stroke={reached ? '#fff' : 'rgba(255,255,255,.18)'} strokeOpacity={reached ? 0.5 : 1} strokeWidth="2" strokeLinejoin="round" />
                  <text x="30" y="37" textAnchor="middle" fontSize="19" fontWeight="700" className="num" fill={reached ? '#0A0D18' : 'var(--color-ink3)'}>{m.level}</text>
                </svg>
                <span className={`mt-1 text-[0.6875rem] font-semibold leading-tight ${reached ? '' : 'text-ink3'}`}>{m.title}</span>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="mt-7" aria-label="Missions">
        <SectionHeader title="Missions"
          action={<button type="button" onClick={() => openQuest({ skillId: id })} className="press -mr-2 flex h-11 items-center gap-1 px-2 text-[0.8125rem] font-semibold text-violet-soft"><Plus size={16} /> Add</button>} />
        {views.length === 0 ? (
          <div className="card"><EmptyState icon="Swords" title="No missions for this skill" body="Add a mission to start earning XP here."
            action={<Button onClick={() => openQuest({ skillId: id })}><Plus size={18} /> Add mission</Button>} /></div>
        ) : (
          <div className="rows">{views.map((v) => <QuestCard key={v.quest.id} view={v} />)}</div>
        )}
      </section>

      {mine.length > 0 && (
        <section className="mt-7" aria-label="Recent completions">
          <SectionHeader title="Recent" />
          <ul className="rows">
            {[...mine].reverse().slice(0, 5).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-3">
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
