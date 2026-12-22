import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { Button, Chip, EmptyState } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { CATEGORIES, LIBRARY } from '../../domain/library'
import { QuestCard } from './QuestCard'
import { QuestHub } from '../../components/ui/QuestHub'
import { useQuestViews, type QuestView } from '../../hooks/useQuestViews'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useToday } from '../../hooks/useToday'

type Filter = 'today' | 'daily' | 'weekly' | 'once' | 'done'
const FILTERS: { v: Filter; label: string }[] = [
  { v: 'today', label: 'Today' }, { v: 'daily', label: 'Daily' }, { v: 'weekly', label: 'Weekly' },
  { v: 'once', label: 'One-off' }, { v: 'done', label: 'Done' },
]
const EMPTY: Record<Filter, { title: string; body: string }> = {
  today: { title: 'Nothing left today', body: 'You have cleared every available mission. Add another or rest up.' },
  daily: { title: 'No daily missions', body: 'Daily missions reset every midnight and keep your streak alive.' },
  weekly: { title: 'No weekly missions', body: 'Weekly missions are great for bigger goals such as a long training session.' },
  once: { title: 'No one-off missions', body: 'One-off missions are tasks you complete once, like “Book a driving lesson”.' },
  done: { title: 'Nothing completed yet', body: 'Finished one-off missions and today’s done missions show up here.' },
}

export function QuestsScreen() {
  const [filter, setFilter] = useState<Filter>('today')
  const views = useQuestViews()
  const completions = useGameStore((s) => s.completions)
  const openQuest = useUiStore((s) => s.openQuest)
  const today = useToday()

  const doneToday = (v: QuestView) => {
    const last = [...completions].reverse().find((c) => c.questId === v.quest.id)
    return last?.date === today
  }
  const list = views.filter((v) => {
    switch (filter) {
      case 'today': return v.status === 'available' || doneToday(v)
      case 'daily': return v.quest.recurrence === 'daily'
      case 'weekly': return v.quest.recurrence === 'weekly'
      case 'once': return v.quest.recurrence === 'once' && v.status === 'available'
      case 'done': return v.status === 'done'
    }
  })
  const main = list.filter((v) => v.quest.tier === 'main')
  const side = list.filter((v) => v.quest.tier !== 'main')

  return (
    <Screen title="Missions">
      <QuestHub />
      <Link to="/discover" className="press flex h-12 items-center gap-3 rounded-[14px] border border-line-strong px-3.5 text-ink2">
        <Search size={19} className="text-violet-soft" aria-hidden="true" /><span className="flex-1 truncate">Search {LIBRARY.length} missions</span>
      </Link>
      <nav aria-label="Missions by subject" className="hscroll scroll-px-4 -mx-4 mb-4 mt-3 flex gap-1 px-2.5">
        {CATEGORIES.map((c) => (
          <Link key={c.key} to={`/discover?c=${c.key}`} className="press flex w-[74px] shrink-0 flex-col items-center gap-1.5 text-center text-[0.75rem] font-semibold">
            <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: `radial-gradient(circle at 34% 30%, color-mix(in srgb, ${c.color} 82%, #fff), ${c.color} 45%, color-mix(in srgb, ${c.color} 45%, #060814))` }}><Icon name={c.skill.icon} size={21} className="text-[#0A0D18]" strokeWidth={2.3} /></span>{c.short}
          </Link>
        ))}
      </nav>
      <div role="tablist" aria-label="Mission filter" className="hscroll scroll-px-4 sticky top-0 z-10 -mx-4 flex gap-2 bg-bg/95 px-4 pb-3 pt-1">
        {FILTERS.map((f) => (
          <Chip key={f.v} active={filter === f.v} onClick={() => setFilter(f.v)} role="tab" aria-selected={filter === f.v}>{f.label}</Chip>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="mt-2">
          <EmptyState icon="Target" title={EMPTY[filter].title} body={EMPTY[filter].body}
            action={filter !== 'done' ? <Button onClick={() => openQuest()}><Plus size={18} /> New mission</Button> : undefined} />
        </div>
      ) : (
        <div className="space-y-6">
          {main.length > 0 && <Group label="Main missions" views={main} />}
          {side.length > 0 && <Group label={main.length > 0 ? 'Side missions' : filter === 'today' ? 'Available now' : 'Missions'} views={side} />}
        </div>
      )}
    </Screen>
  )
}

function Group({ label, views }: { label: string; views: QuestView[] }) {
  return (
    <section>
      <h2 className="mb-1 text-[1.0625rem] font-bold">{label}</h2>
      <div className="rows">{views.map((v) => <QuestCard key={v.quest.id} view={v} />)}</div>
    </section>
  )
}
