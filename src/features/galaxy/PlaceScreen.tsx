import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronRight, Clock, Radio } from 'lucide-react'
import { Button, IconButton } from '../../components/ui/primitives'
import { AscentBar } from '../../components/ui/Progress'
import { CheckMark } from '../../components/ui/CheckMark'
import { Icon } from '../../components/ui/Icon'
import { ItemPreview } from '../../components/ui/ItemPreview'
import { BossArt } from '../../components/ui/BossArt'
import { Scene } from '../../components/art/Scene'
import { sceneGround } from '../../components/art/scenes'
import { MyShip } from '../../components/ship/Ship'
import { LiveNova } from '../../components/fx/Nova'
import { SummonSheet } from '../bosses/SummonSheet'
import { regionViews } from '../../domain/map'
import { BOSS_TEMPLATES, bossProgress, type BossTemplate } from '../../domain/bosses'
import { CAMPAIGN_TEMPLATES } from '../../domain/campaigns'
import { categoryByKey } from '../../domain/library'
import { DIFFICULTY_XP } from '../../domain/xp'
import { ITEMS, owns } from '../../domain/items'
import { MARK } from '../../domain/ship'
import { completeSignal, pointOf, undoWithNote } from '../../hooks/useComplete'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'

/** On the ground: this world's own missions, what is left to chart, and who guards it. */
export function PlaceScreen() {
  const { key = '' } = useParams()
  const nav = useNavigate()
  const s = useGameStore()
  const talk = useUiStore((u) => u.openTalk)
  const [pick, setPick] = useState<BossTemplate | null>(null)
  const v = regionViews(s).find((x) => x.region.key === key)
  if (!v?.open) return <Navigate to={`/map${v ? `?go=${key}` : ''}`} replace />
  const r = v.region
  const boss = BOSS_TEMPLATES.find((b) => b.key === r.boss)
  const fight = Object.values(s.bosses).find((b) => b.template === r.boss && !bossProgress(b, s).defeated)
  const beaten = Object.values(s.bosses).some((b) => b.template === r.boss && bossProgress(b, s).defeated)
  const camp = CAMPAIGN_TEMPLATES.find((c) => c.key === r.campaign)
  const loot = ITEMS.filter((i) => i.unlock.kind === 'region' && i.unlock.key === r.key)
  const seen = v.signals.filter((x) => x.state !== 'faint'), faint = v.signals.length - seen.length

  return (
    <main className="screen-in scroll-area relative min-h-0 flex-1" style={{ paddingBottom: 'calc(var(--sab) + 104px)' }}>
      <section aria-label="Landing site" className="relative h-[320px] overflow-hidden" style={{ background: sceneGround(r.key) }}>
        <div className="absolute inset-0"><Scene name={r.key} /></div>
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/80 via-black/45 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg to-transparent" />
        <div className="relative flex items-start gap-1 px-3 pt-[calc(var(--sat)+8px)]">
          <IconButton label="Back to the galaxy" className="!text-ink" onClick={() => nav(`/map?go=${r.key}`)}><ArrowLeft size={22} /></IconButton>
          <div className="min-w-0 flex-1 pt-1.5"><h1 className="text-[1.375rem] font-bold leading-tight">{r.name}</h1><p className="text-[0.875rem] text-ink">{r.line}</p></div>
        </div>
        {/* the ship on its landing legs */}
        <div className="absolute bottom-5 right-7" aria-hidden="true">
          <span className="absolute bottom-[14px] left-1/2 h-3 w-24 -translate-x-1/2 rounded-full bg-black/45" />
          <MyShip size={112} thrust="off" className="relative" />
        </div>
        <button type="button" aria-label={`Ask Nova about ${r.name}`} onClick={() => talk('story')} className="press absolute bottom-[112px] left-[92px] rounded-bl-[3px] rounded-[12px] bg-[#F4F5FF] px-3 py-1.5 text-[0.8125rem] font-semibold text-[#1a1d33]">Tell me about here</button>
        <div className="absolute bottom-3 left-4"><LiveNova size={104} /></div>
      </section>

      <div className="px-4 sm:px-5">
        <section aria-label="Signals" className="mt-4">
          <h2 className="text-[1.0625rem] font-bold">Special missions</h2>
          <p className="text-[0.8125rem] text-ink2">Only found here. Each one counts once.</p>
          <ul className="rows mt-1">
            {seen.map(({ key: k, signal: g, state }) => {
              const done = state === 'done', cat = categoryByKey[g.cat]
              return (
                <li key={k} className="flex items-center">
                  <button type="button" aria-pressed={done} aria-label={done ? `Undo completion of ${g.title}` : `Complete ${g.title}`} className="press -ml-2 flex h-16 w-14 shrink-0 items-center justify-center"
                    onClick={(e) => { const at = pointOf(e.currentTarget); const last = done ? [...s.completions].reverse().find((c) => c.questId === k) : undefined; if (last) undoWithNote(last.id, last.xp); else completeSignal(k, at) }}><CheckMark done={done} /></button>
                  <span className="min-w-0 flex-1 py-2.5"><span className={`block font-semibold leading-snug ${done ? 'text-ink2 line-through decoration-ink3' : ''}`}>{g.title}</span>
                    <span className="mt-0.5 flex items-center gap-2.5 text-[0.75rem] text-ink3"><span className="font-medium" style={{ color: cat.color }}>{cat.short}</span><span className="inline-flex items-center gap-1"><Clock size={12} />{g.minutes} min</span></span></span>
                  <span className={`num shrink-0 pl-2 font-bold ${done ? 'text-ink3' : 'text-violet-soft'}`}>+{DIFFICULTY_XP[g.difficulty]}</span>
                </li>
              )
            })}
            {faint > 0 && (
              <li><button type="button" onClick={() => nav('/hangar?s=cockpit')} className="press flex min-h-14 w-full items-center gap-3 py-2 text-left text-[0.875rem] text-ink2"><Radio size={20} className="ml-2 mr-1 text-violet-soft" aria-hidden="true" /><span className="flex-1">{faint} more too faint to read. A Mark {MARK[s.ship.cockpit + 1]} cockpit picks up the next.</span><ChevronRight size={17} className="text-ink3" /></button></li>
            )}
          </ul>
        </section>

        <section aria-label="Chart this world" className="mt-7">
          <h2 className="text-[1.0625rem] font-bold">{v.charted ? <span className="text-gold">Charted</span> : 'Chart this world'}</h2>
          <ul className="mt-2 space-y-3">
            {v.tasks.map((t) => <li key={t.label}><p className="mb-1 flex justify-between text-[0.875rem]"><span className={t.done ? 'text-emerald' : ''}>{t.label}</span><span className="num text-ink2">{t.current}/{t.target}</span></p><AscentBar size="sm" value={t.current / t.target} color={t.done ? 'var(--color-emerald)' : r.hue} label={`${t.label}, ${t.current} of ${t.target}`} /></li>)}
          </ul>
          {loot.length > 0 && <div className="mt-4 grid grid-cols-2 gap-3">{loot.slice(0, 4).map((d) => <span key={d.id} className="flex items-center gap-2.5"><span aria-hidden="true"><ItemPreview item={d} size={50} /></span><span className="text-[0.8125rem]"><span className="block font-semibold">{d.name}</span><span className={owns(s, d.id) ? 'text-emerald' : 'text-ink3'}>{owns(s, d.id) ? 'Yours' : 'Reward'}</span></span></span>)}</div>}
        </section>

        {boss && (
          <section aria-label="Guardian" className="mt-7">
            <h2 className="mb-2 text-[1.0625rem] font-bold">Guarded by</h2>
            <div className="flex items-center gap-3 overflow-hidden rounded-[18px] py-3 pl-3 pr-4" style={{ background: `linear-gradient(100deg, ${boss.color}40, ${boss.color}08 75%)` }}>
              <BossArt art={boss.art} color={boss.color} size={92} />
              <div className="min-w-0 flex-1"><p className="font-bold leading-tight">{boss.name}</p><p className="mb-2.5 mt-0.5 line-clamp-2 text-[0.8125rem] text-ink2">{boss.description}</p>
                <Button variant="secondary" className="!h-11" onClick={() => (fight ? nav(`/bosses/${fight.id}`) : setPick(boss))}>{fight ? 'Continue the battle' : beaten ? 'Challenge again' : 'Challenge'}</Button></div>
            </div>
          </section>
        )}

        <section aria-label="More missions" className="mt-7">
          <h2 className="mb-1 text-[1.0625rem] font-bold">More that fits this world</h2>
          <ul className="rows">
            {r.cats.map((c) => <li key={c}><button type="button" onClick={() => nav(`/discover?c=${c}`)} className="press flex min-h-[52px] w-full items-center gap-3.5 text-left font-semibold"><Icon name={categoryByKey[c].skill.icon} size={20} style={{ color: categoryByKey[c].color }} /><span className="flex-1">{categoryByKey[c].short} missions</span><ChevronRight size={17} className="text-ink3" /></button></li>)}
            {camp && <li><button type="button" onClick={() => nav('/campaigns')} className="press flex min-h-[52px] w-full items-center gap-3.5 text-left font-semibold"><Icon name={camp.icon} size={20} style={{ color: camp.color }} /><span className="flex-1">Campaign: {camp.title}</span><ChevronRight size={17} className="text-ink3" /></button></li>}
          </ul>
        </section>
      </div>
      {pick && <SummonSheet template={pick} onClose={() => setPick(null)} />}
    </main>
  )
}
