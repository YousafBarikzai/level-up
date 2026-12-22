import { useDeferredValue, useMemo, useState } from 'react'
import { Check, Clock, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { Button, Chip, IconButton, inputCls } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { MyNova } from '../../components/fx/Nova'
import { CATEGORIES, LIBRARY, categoryByKey, searchLibrary, skillForCategory, type CategoryKey, type QuestTemplate } from '../../domain/library'
import { recommend } from '../../domain/recommend'
import { DIFFICULTIES, DIFFICULTY_XP } from '../../domain/xp'
import { DIFF_COLOR, DIFF_LABEL } from '../quests/QuestCard'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useToday } from '../../hooks/useToday'
import type { Difficulty, Recurrence } from '../../domain/types'

const REC: Record<Recurrence, string> = { daily: 'Daily', weekly: 'Weekly', once: 'One-off' }
const TIMES = [10, 20, 45]

/** Search and browse the quest library. Everything runs on the device. */
export function DiscoverScreen() {
  const [params, setParams] = useSearchParams()
  const cat = (params.get('c') ?? '') as CategoryKey | ''
  const [q, setQ] = useState(params.get('q') ?? '')
  const query = useDeferredValue(q)
  const [filters, setFilters] = useState(false)
  const [max, setMax] = useState(0)
  const [diff, setDiff] = useState<Difficulty | ''>('')
  const [rec, setRec] = useState<Recurrence | ''>('')
  const today = useToday()
  const skills = useGameStore((s) => s.skills)
  const quests = useGameStore((s) => s.quests)
  const completions = useGameStore((s) => s.completions)
  const prefs = useGameStore((s) => s.prefs)
  const campaigns = useGameStore((s) => s.campaigns)
  const forYou = useMemo(() => recommend(useGameStore.getState(), today, { limit: 8 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [today, skills, quests, completions, prefs, campaigns])
  const active = [max, diff, rec].filter(Boolean).length
  const browsing = !!(query.trim() || cat || active)
  const results = useMemo(() => (browsing ? searchLibrary(query, { cat: cat || undefined, maxMinutes: max || undefined, difficulty: diff || undefined, recurrence: rec || undefined }) : []), [browsing, query, cat, max, diff, rec])
  const setCat = (c: CategoryKey | '') => setParams(c ? { c } : {}, { replace: true })
  const c = cat ? categoryByKey[cat] : undefined

  return (
    <Screen title="Find a mission" back glow={c?.color}>
      <div className="sticky top-0 z-10 -mx-4 bg-bg/95 px-4 pb-2">
        <div className="relative">
          <Search size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink3" aria-hidden="true" />
          <input type="search" aria-label="Search missions" placeholder="Try tajweed or past paper" value={q} onChange={(e) => setQ(e.target.value)}
            className={`${inputCls} !pl-11 !pr-[92px] [&::-webkit-search-cancel-button]:hidden`} />
          <div className="absolute right-0.5 top-0.5 flex">
            {q && <IconButton label="Clear search" onClick={() => setQ('')}><X size={18} /></IconButton>}
            <IconButton label={`Filters${active ? `, ${active} on` : ''}`} aria-expanded={filters} onClick={() => setFilters((v) => !v)} className={active || filters ? '!text-violet-soft' : ''}><SlidersHorizontal size={18} /></IconButton>
          </div>
        </div>
        {filters && (
          <div className="space-y-2 pt-3">
            <Row label="Time">{TIMES.map((t) => <Chip key={t} active={max === t} onClick={() => setMax(max === t ? 0 : t)}>{t} min or less</Chip>)}</Row>
            <Row label="Level">{DIFFICULTIES.map((d) => <Chip key={d} active={diff === d} onClick={() => setDiff(diff === d ? '' : d)}>{DIFF_LABEL[d]}</Chip>)}</Row>
            <Row label="Repeats">{(Object.keys(REC) as Recurrence[]).map((r) => <Chip key={r} active={rec === r} onClick={() => setRec(rec === r ? '' : r)}>{REC[r]}</Chip>)}</Row>
          </div>
        )}
        <div className="hscroll -mx-4 mt-2 flex gap-2 px-4" role="group" aria-label="Categories">
          <Chip active={!cat} onClick={() => setCat('')}>Everything</Chip>
          {CATEGORIES.map((k) => <Chip key={k.key} active={cat === k.key} color={k.color} onClick={() => setCat(cat === k.key ? '' : k.key)}><Icon name={k.skill.icon} size={15} />{k.short}</Chip>)}
        </div>
      </div>

      {!browsing ? (
        <>
          <section aria-label="For you" className="mt-4">
            <h2 className="text-[1.25rem] font-bold leading-tight">Picked for you</h2>
            <p className="mb-1 mt-0.5 text-[0.8125rem] text-ink2">From your skills, goals and the last two weeks.</p>
            <ul className="rows">{forYou.map((r) => <TemplateRow key={r.template.id} t={r.template} reason={r.reason} />)}</ul>
          </section>
          <section aria-label="Browse" className="mt-8">
            <h2 className="mb-2 text-[1.25rem] font-bold leading-tight">Browse {LIBRARY.length} missions</h2>
            <ul className="rows">
              {CATEGORIES.map((k) => (
                <li key={k.key}><button type="button" onClick={() => setCat(k.key)} className="press flex min-h-[60px] w-full items-center gap-4 text-left">
                  <span className="flex w-8 justify-center" style={{ color: k.color }}><Icon name={k.skill.icon} size={26} strokeWidth={1.7} /></span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{k.name}</span><span className="text-[0.8125rem] text-ink3">{k.line}</span></span>
                  <span className="num text-[0.8125rem] text-ink3">{LIBRARY.filter((t) => t.cat === k.key).length}</span>
                </button></li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <section aria-label="Results" className="mt-4">
          <h2 className="text-[1.25rem] font-bold leading-tight">{c && !query.trim() ? c.name : 'Results'}</h2>
          <p className="mb-1 mt-0.5 text-[0.8125rem] text-ink2" aria-live="polite">{results.length} {results.length === 1 ? 'mission' : 'missions'}{c && !query.trim() ? ` · ${c.line}` : ''}</p>
          {results.length ? <ul className="rows">{results.map((t) => <TemplateRow key={t.id} t={t} />)}</ul> : <NoResults q={query} />}
        </section>
      )}
    </Screen>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div role="group" aria-label={label} className="hscroll -mx-4 flex gap-2 px-4">{children}</div>
}

function NoResults({ q }: { q: string }) {
  const add = useGameStore((s) => s.addQuest)
  const toast = useUiStore((s) => s.pushToast)
  const openQuest = useUiStore((s) => s.openQuest)
  const title = q.trim()
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <MyNova size={104} mood="surprised" />
      <p className="mt-3 font-semibold">{title ? 'That one is not in my library yet' : 'No mission fits all those filters'}</p>
      <p className="mt-1 max-w-[30ch] text-ink2">{title ? 'So write the first version yourself.' : 'Remove one and try again.'}</p>
      {title ? <Button className="mt-4 max-w-full" onClick={() => { add({ title, skillIds: [], difficulty: 'easy', recurrence: 'once', tier: 'side' }); toast({ kind: 'info', title: 'Mission created', subtitle: title }, 2500) }}><span className="truncate">Add “{title}”</span></Button>
        : <Button className="mt-4" onClick={() => openQuest()}>Write a mission</Button>}
    </div>
  )
}

/** One library quest. Tap to customise, or use the plus to take it as it is. */
export function TemplateRow({ t, reason }: { t: QuestTemplate; reason?: string }) {
  const openQuest = useUiStore((s) => s.openQuest)
  const toast = useUiStore((s) => s.pushToast)
  const mine = useGameStore((s) => Object.values(s.quests).some((q) => !q.archived && q.templateId === t.id))
  const cat = categoryByKey[t.cat]
  const quick = () => {
    const g = useGameStore.getState()
    const skill = skillForCategory(t.cat, Object.values(g.skills))
    g.addQuest({ title: t.title, skillIds: skill ? [skill.id] : [], difficulty: t.difficulty, customXp: t.xp !== DIFFICULTY_XP[t.difficulty] ? t.xp : undefined, recurrence: t.recurrence, tier: 'side', minutes: t.minutes, templateId: t.id, notes: t.tip })
    toast({ kind: 'info', title: 'Added to your missions', subtitle: t.title }, 2500)
  }
  return (
    <li className="flex items-center gap-1">
      <button type="button" onClick={() => openQuest({ templateId: t.id })} aria-label={`Customise ${t.title}`} className="min-w-0 flex-1 py-3 text-left">
        {reason && <span className="mb-0.5 block text-[0.75rem] font-semibold" style={{ color: cat.color }}>{reason}</span>}
        <span className="block font-semibold leading-snug">{t.title}</span>
        <span className="mt-0.5 block text-[0.8125rem] leading-snug text-ink2">{t.tip}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 text-[0.75rem] text-ink3">
          <span className="num font-bold text-violet-soft">+{t.xp} XP</span>
          <span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden="true" />{t.minutes} min</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full" style={{ background: DIFF_COLOR[t.difficulty] }} />{DIFF_LABEL[t.difficulty]}</span>
          <span>{REC[t.recurrence]}</span>
        </span>
      </button>
      {mine ? <span className="flex h-11 w-11 items-center justify-center text-emerald" role="img" aria-label="Already in your missions"><Check size={20} /></span>
        : <IconButton label={`Add ${t.title}`} className="bg-s2 !text-violet-soft" onClick={quick}><Plus size={20} /></IconButton>}
    </li>
  )
}
