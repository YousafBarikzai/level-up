import { useState } from 'react'
import { Minus, Moon, Plus } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button, Chip, IconButton, Segmented, Switch } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useToday } from '../../hooks/useToday'
import { CATEGORIES } from '../../domain/library'
import { WORKLOAD } from '../../domain/missions'
import { NOVA_LINES } from '../../domain/cosmetics'
import type { Goals, Workload } from '../../domain/types'

const GOALS: { key: keyof Goals; label: string; step: number; min: number; max: number; unit: string }[] = [
  { key: 'dailyQuests', label: 'Missions a day', step: 1, min: 1, max: 20, unit: '' },
  { key: 'weeklyDays', label: 'Active days a week', step: 1, min: 1, max: 7, unit: '' },
  { key: 'weeklyXp', label: 'XP a week', step: 50, min: 50, max: 10000, unit: ' XP' },
]

export function GoalSteppers() {
  const goals = useGameStore((s) => s.goals)
  const setGoals = useGameStore((s) => s.setGoals)
  return (
    <ul className="rows">
      {GOALS.map((g) => (
        <li key={g.key} className="flex items-center gap-1 py-1.5">
          <span className="flex-1 font-medium">{g.label}</span>
          <IconButton label={`Lower ${g.label}`} disabled={goals[g.key] <= g.min} className="bg-s2 disabled:opacity-40" onClick={() => setGoals({ [g.key]: Math.max(g.min, goals[g.key] - g.step) })}><Minus size={16} /></IconButton>
          <span className="num w-20 text-center font-bold" aria-live="polite">{goals[g.key].toLocaleString('en-GB')}{g.unit}</span>
          <IconButton label={`Raise ${g.label}`} disabled={goals[g.key] >= g.max} className="bg-s2 disabled:opacity-40" onClick={() => setGoals({ [g.key]: Math.min(g.max, goals[g.key] + g.step) })}><Plus size={16} /></IconButton>
        </li>
      ))}
    </ul>
  )
}

export function MissionSettings({ onClose }: { onClose: () => void }) {
  const prefs = useGameStore((s) => s.prefs)
  const setPrefs = useGameStore((s) => s.setPrefs)
  const toggleRest = useGameStore((s) => s.toggleRest)
  const today = useToday()
  const resting = useGameStore((s) => s.restDays.includes(today))
  const doneToday = useGameStore((s) => s.completions.some((c) => c.date === today))
  const react = useUiStore((s) => s.novaReact)
  const [load, setLoad] = useState<Workload>(prefs.workload)
  const [interests, setInterests] = useState(prefs.interests)
  const save = () => { if (load !== prefs.workload || interests.join() !== prefs.interests.join()) setPrefs({ workload: load, interests }); onClose() }
  return (
    <Sheet open onClose={save} title="Your pace" footer={<Button size="lg" full onClick={save}>Done</Button>}>
      <div className="space-y-7 pb-3">
        <section>
          <h3 className="mb-2 font-semibold">How much fits into a day?</h3>
          <Segmented label="Workload" value={load} onChange={setLoad} options={(Object.keys(WORKLOAD) as Workload[]).map((k) => ({ value: k, label: WORKLOAD[k].label, sub: `${WORKLOAD[k].count} missions` }))} />
        </section>
        <section className="flex items-center gap-3">
          <Moon size={20} className="shrink-0 text-violet-soft" aria-hidden="true" />
          <div className="flex-1"><p className="font-semibold">Rest today</p><p className="text-[0.8125rem] text-ink2">{doneToday ? 'You have already done something today, so your streak is safe.' : 'Keeps your streak. You can still do a mission if you feel like it.'}</p></div>
          <Switch label="Rest today" checked={resting} onChange={(v) => { if (doneToday) return; toggleRest(today); if (v) react('sleepy', NOVA_LINES.rest[Math.floor(Math.random() * NOVA_LINES.rest.length)], 6000) }} />
        </section>
        <section>
          <h3 className="mb-1 font-semibold">Personal goals</h3>
          <GoalSteppers />
        </section>
        <section>
          <h3 className="mb-1 font-semibold">What interests you?</h3>
          <p className="mb-3 text-[0.8125rem] text-ink2">Suggestions lean this way. Worked out on your phone, never sent anywhere.</p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Chip key={c.key} active={interests.includes(c.key)} color={c.color} onClick={() => setInterests((v) => (v.includes(c.key) ? v.filter((x) => x !== c.key) : [...v, c.key]))}><Icon name={c.skill.icon} size={15} />{c.short}</Chip>
            ))}
          </div>
        </section>
      </div>
    </Sheet>
  )
}
