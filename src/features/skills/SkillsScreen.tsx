import { useMemo, useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { SkillCard } from './SkillCard'
import { EmptyState, Button } from '../../components/ui/primitives'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { skillXpMap } from '../../domain/progress'

export function SkillsScreen() {
  const skillsMap = useGameStore((s) => s.skills)
  const quests = useGameStore((s) => s.quests)
  const completions = useGameStore((s) => s.completions)
  const openSkill = useUiStore((s) => s.openSkill)
  const [showArchived, setShowArchived] = useState(false)
  const xp = useMemo(() => skillXpMap(completions), [completions])
  const all = Object.values(skillsMap).sort((a, b) => a.order - b.order)
  const active = all.filter((s) => !s.archived)
  const archived = all.filter((s) => s.archived)
  const count = (id: string) => Object.values(quests).filter((q) => !q.archived && q.skillIds.includes(id)).length

  return (
    <Screen title="Skills">
      {active.length === 0 ? (
        <div className="card mt-2">
          <EmptyState icon="Hexagon" title="No skills yet" body="Skills are the areas of life you want to level up, like Arabic or Football."
            action={<Button onClick={() => openSkill()}><Plus size={18} /> Create a skill</Button>} />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 min-[600px]:grid-cols-3">
          {active.map((s) => <SkillCard key={s.id} skill={s} xp={xp[s.id] ?? 0} questCount={count(s.id)} />)}
          <button type="button" onClick={() => openSkill()}
            className="press flex min-h-[132px] flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-line-strong text-ink2">
            <Plus size={24} /><span className="text-[0.8125rem] font-semibold">New skill</span>
          </button>
        </div>
      )}
      {archived.length > 0 && (
        <section className="mt-8">
          <button type="button" onClick={() => setShowArchived((v) => !v)} aria-expanded={showArchived}
            className="press flex h-11 w-full items-center justify-between text-ink2">
            <span className="micro">Archived · {archived.length}</span>
            <ChevronDown size={18} className={showArchived ? 'rotate-180' : ''} />
          </button>
          {showArchived && (
            <div className="mt-2 grid grid-cols-2 gap-3 min-[600px]:grid-cols-3">
              {archived.map((s) => <SkillCard key={s.id} skill={s} xp={xp[s.id] ?? 0} questCount={count(s.id)} />)}
            </div>
          )}
        </section>
      )}
    </Screen>
  )
}
