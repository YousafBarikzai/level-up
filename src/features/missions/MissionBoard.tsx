import { useState } from 'react'
import { Clock, RefreshCw, Settings2, Sparkle } from 'lucide-react'
import { useGameStore } from '../../store/useGameStore'
import { useToday } from '../../hooks/useToday'
import { completeTemplate, pointOf, undoWithNote, useQuestToggle } from '../../hooks/useComplete'
import { bonusFor, MISSION_COINS, missionDone, weeklyMissions, WORKLOAD } from '../../domain/missions'
import { templateById, categoryByKey } from '../../domain/library'
import { baseXp } from '../../domain/xp'
import type { Mission } from '../../domain/types'
import { IconButton } from '../../components/ui/primitives'
import { AscentBar } from '../../components/ui/Progress'
import { Coin } from '../../components/ui/PlayerParts'
import { CheckMark } from '../../components/ui/CheckMark'
import { useUiStore } from '../../store/useUiStore'
import { MissionSettings } from './MissionSettings'

/** Today's recommended work. Suggestions can be swapped freely; nothing here ever counts against the player. */
export function MissionBoard() {
  const state = useGameStore()
  const today = useToday()
  const [tab, setTab] = useState<'day' | 'week'>('day')
  const [settings, setSettings] = useState(false)
  const items = state.missions?.date === today ? state.missions.items : []
  const done = items.filter((m) => missionDone(m, { ...state, today }))
  const bonus = bonusFor(today)
  const todays = state.completions.filter((c) => c.date === today)
  const bonusMet = todays.length > 0 && bonus.met({ todays, s: state, today })
  const resting = state.restDays.includes(today)
  const weekly = weeklyMissions(state, today)
  const allDone = items.length > 0 && done.length === items.length

  return (
    <section aria-label="Missions" className="facet">
      <header className="flex items-center gap-1 pl-5 pr-2 pt-2">
        <div role="tablist" aria-label="Mission board" className="flex flex-1 gap-5">
          {([['day', 'Today'], ['week', 'This week']] as const).map(([k, l]) => (
            <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`press relative h-11 text-[0.9375rem] font-semibold ${tab === k ? 'text-ink' : 'text-ink3'}`}>
              {l}{tab === k && <span className="absolute inset-x-0 bottom-1.5 h-0.5 rounded-full bg-violet-soft" />}
            </button>
          ))}
        </div>
        <span className="num text-[0.8125rem] font-semibold text-ink3">{tab === 'day' ? `${done.length}/${items.length}` : `${weekly.filter((w) => w.done).length}/${weekly.length}`}</span>
        <IconButton label="Mission settings" onClick={() => setSettings(true)}><Settings2 size={19} /></IconButton>
      </header>

      {tab === 'day' ? (
        <>
          {resting && <p className="mx-5 mb-1 text-[0.8125rem] text-violet-soft">Rest day. Your streak is safe and everything below is optional.</p>}
          <ul className="rows">{items.map((m) => <Row key={m.id} m={m} done={done.includes(m)} />)}</ul>
          <footer className="flex items-center gap-3 border-t border-line py-3 pl-5 pr-6 text-[0.8125rem]">
            <span className={`flex min-w-0 flex-1 items-center gap-2 ${bonusMet ? 'text-gold' : 'text-ink2'}`}>
              <Sparkle size={15} className="shrink-0" aria-hidden="true" /><span className="leading-snug">{bonusMet ? 'Bonus done: ' : 'Bonus: '}{bonus.text.charAt(0).toLowerCase() + bonus.text.slice(1)}</span>
            </span>
            <span className="num flex items-center gap-1 font-bold text-gold"><Coin size={14} />{MISSION_COINS.bonus}</span>
          </footer>
          {allDone && <p className="border-t border-line px-5 py-2.5 text-center text-[0.8125rem] font-semibold text-emerald">Board cleared. The rest of the day is yours.</p>}
        </>
      ) : (
        <ul className="rows pb-2">
          {weekly.map((w) => (
            <li key={w.key} className="px-5 py-3.5">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className={`font-semibold ${w.done ? 'text-emerald' : ''}`}>{w.text}</span>
                <span className="num flex items-center gap-1 text-[0.8125rem] font-bold text-gold"><Coin size={14} />{MISSION_COINS.weekly}</span>
              </div>
              <div className="flex items-center gap-3"><AscentBar size="sm" value={w.current / w.target} label={`${w.text}, ${w.current} of ${w.target}`} color={w.done ? 'var(--color-emerald)' : undefined} /><span className="num shrink-0 text-[0.75rem] text-ink3">{w.current}/{w.target}</span></div>
            </li>
          ))}
          <li className="px-5 py-3 text-[0.8125rem] text-ink3">Sized for a {WORKLOAD[state.prefs.workload].label.toLowerCase()} week. New ones arrive on {state.profile?.settings.weekStartsOn === 0 ? 'Sunday' : 'Monday'}.</li>
        </ul>
      )}
      {settings && <MissionSettings onClose={() => setSettings(false)} />}
    </section>
  )
}

function Row({ m, done }: { m: Mission; done: boolean }) {
  const quest = useGameStore((s) => s.quests[m.ref])
  const skills = useGameStore((s) => s.skills)
  const swap = useGameStore((s) => s.swapMission)
  const openQuest = useUiStore((s) => s.openQuest)
  const toggle = useQuestToggle()
  const t = m.kind === 'template' ? templateById.get(m.ref) : undefined
  const last = useGameStore((s) => (done ? [...s.completions].reverse().find((c) => c.questId === (m.kind === 'quest' ? m.ref : `tpl:${m.ref}`)) : undefined))
  const title = quest?.title ?? t?.title ?? last?.questTitle ?? 'Mission'
  const xp = quest ? baseXp(quest) : t?.xp ?? last?.baseXp ?? 0
  const skill = quest?.skillIds.map((id) => skills[id]).find(Boolean)
  const tint = skill?.color ?? (t ? categoryByKey[t.cat].color : 'var(--color-ink3)')
  const minutes = quest?.minutes ?? t?.minutes
  return (
    <li className="flex items-center">
      <button type="button" aria-pressed={done} aria-label={done ? `Undo completion of ${title}` : `Complete ${title}`}
        className="press ml-1 flex h-16 w-14 shrink-0 items-center justify-center"
        onClick={(e) => { const at = pointOf(e.currentTarget); if (done && last) undoWithNote(last.id, last.xp); else if (quest) toggle(quest.id, false, at); else if (t) completeTemplate(t.id, at) }}>
        <CheckMark done={done} />
      </button>
      <button type="button" className="flex min-h-16 min-w-0 flex-1 flex-col justify-center py-2.5 text-left"
        aria-label={quest ? `Edit mission ${title}` : `Customise and add ${title}`} onClick={() => openQuest(quest ? { questId: quest.id } : { templateId: m.ref })}>
        <span className={`line-clamp-2 font-semibold leading-snug ${done ? 'text-ink2 line-through decoration-ink3' : ''}`}>{title}</span>
        <span className="mt-0.5 flex items-center gap-2.5 text-[0.75rem] text-ink3">
          <span className="truncate font-medium" style={{ color: tint }}>{skill?.name ?? (t ? categoryByKey[t.cat].short : 'General')}</span>
          {!!minutes && <span className="inline-flex shrink-0 items-center gap-1"><Clock size={12} />{minutes} min</span>}
        </span>
      </button>
      <span className={`num shrink-0 px-1 font-bold ${done ? 'text-ink3' : 'text-violet-soft'}`}>+{xp}</span>
      {done ? <span className="w-11" /> : <IconButton label={`Swap ${title} for another`} className="!w-11" onClick={() => swap(m.id)}><RefreshCw size={16} /></IconButton>}
    </li>
  )
}
