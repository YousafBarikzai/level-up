import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Compass, Plus, Trash2 } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { Button, EmptyState, IconButton } from '../../components/ui/primitives'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { BossArt } from '../../components/ui/BossArt'
import { ItemPreview } from '../../components/ui/ItemPreview'
import { Place, Stars } from '../../components/space/Place'
import { MyShip, useShipLook } from '../../components/ship/Ship'
import { flameOf } from '../../components/ship/shipArt'
import { MyNova } from '../../components/fx/Nova'
import { HpBar } from './HpBar'
import { QuestCard } from '../quests/QuestCard'
import { attackName, bossHits, bossProgress, DIFFICULTY_BOSS, objectiveText, PHASE_NAMES } from '../../domain/bosses'
import { ITEMS, owns } from '../../domain/items'
import { REGIONS } from '../../domain/map'
import { formatDayLabel } from '../../domain/dates'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore, type NovaMood } from '../../store/useUiStore'
import { useQuestViews } from '../../hooks/useQuestViews'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useToday } from '../../hooks/useToday'

/** The fight. Real quests are the only weapon; the boss's attacks are theatre and never cost anything. */
export function ArenaScreen() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const s = useGameStore()
  const boss = s.bosses[id]
  const today = useToday()
  const reduced = useReducedMotion()
  const openQuest = useUiStore((u) => u.openQuest)
  const queue = useUiStore((u) => u.queueCelebrations)
  const covered = useUiStore((u) => u.celebrations.length > 0 || !!u.sheet)
  const views = useQuestViews()
  const [f1] = flameOf(useShipLook().engine)
  const [del, setDel] = useState(false)
  const p = boss ? bossProgress(boss, s) : null
  const current = p?.current ?? 0
  const prev = useRef(current)
  const view = useRef<HTMLElement>(null)
  const [hit, setHit] = useState(0)
  const [attack, setAttack] = useState(0)
  const defeated = !!p?.defeated

  useEffect(() => {
    if (current > prev.current) { setHit((n) => n + 1); view.current?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) } // bring the blow into view
    prev.current = current
  }, [current, reduced])
  useEffect(() => {
    if (defeated || reduced || covered || !boss) return
    let off: ReturnType<typeof setTimeout>
    const go = () => { if (document.visibilityState === 'visible') { setAttack((n) => n + 1); off = setTimeout(() => setAttack(0), 2000) } }
    const first = setTimeout(go, 2600), iv = setInterval(go, 11_000)
    return () => { clearTimeout(first); clearInterval(iv); clearTimeout(off) }
  }, [defeated, reduced, covered, boss?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const hits = useMemo(() => (boss ? bossHits(boss, s) : []), [boss, s])
  if (!boss || !p) return <Screen title="Boss" back><EmptyState icon="Sword" title="This boss is gone" body="It may have been removed." action={<Button onClick={() => nav('/bosses')}>All bosses</Button>} /></Screen>

  const o = boss.objective
  const skillId = o.type === 'completions' ? o.skillId : undefined
  const skill = skillId ? s.skills[skillId] : undefined
  const weapons = views.filter((v) => v.status === 'available' && (!skillId || v.quest.skillIds.includes(skillId)) && (o.type !== 'oneoff' || v.quest.recurrence === 'once'))
  const home = REGIONS.find((r) => r.boss === boss.template)?.key
  const shields = p.phases - p.phase
  const drops = ITEMS.filter((i) => i.unlock.kind === 'boss' && i.unlock.key === boss.template)
  const mood: NovaMood = defeated ? 'celebrate' : attack ? 'surprised' : hit ? 'proud' : 'focused'

  return (
    <main ref={view} className="screen-in scroll-area relative min-h-0 flex-1" style={{ paddingBottom: 'calc(var(--sab) + 104px)' }}>
      <section aria-label="Arena" className="relative h-[470px] overflow-hidden bg-[#05070f]">
        <Stars hue={boss.color} hue2={boss.color} fast={hit > 0} />
        {home && <div className="absolute -right-[92px] top-[92px]" style={{ filter: 'brightness(.6)' }} aria-hidden="true"><Place k={home} size={270} still /></div>}
        <div className="absolute inset-0" style={{ background: `radial-gradient(60% 40% at 50% 46%, ${boss.color}38, transparent 75%), linear-gradient(180deg, rgba(5,7,16,.9), rgba(5,7,16,.4) 28%, transparent 42%, transparent 78%, var(--color-bg))` }} />
        <header className="relative px-4 pt-[calc(var(--sat)+8px)]">
          <div className="flex items-center"><IconButton label="Back" className="-ml-2 !text-ink" onClick={() => nav('/bosses')}><ArrowLeft size={22} /></IconButton>
            <h1 className="min-w-0 flex-1 truncate text-center text-[1.25rem] font-bold">{boss.name}</h1>
            <IconButton label="Remove boss" className="-mr-2" onClick={() => setDel(true)}><Trash2 size={18} /></IconButton></div>
          <div className="mt-1.5"><HpBar hp={p.hp} color={boss.color} phases={p.phases} tall label={`${boss.name} health`} /></div>
          <p className="num mt-1.5 flex justify-between text-[0.8125rem] font-semibold"><span style={{ color: defeated ? 'var(--color-gold)' : '#FF9AA5' }}>{defeated ? 'Defeated' : `HP ${Math.round(p.hp * 100)}%`}</span><span className="text-ink2">{defeated ? p.label : p.phases > 1 ? `Phase ${p.phase}: ${PHASE_NAMES[p.phase - 1]}` : p.label}</span></p>
        </header>

        <div className="absolute inset-x-0 top-[132px] flex justify-center">
          <div key={`l${attack}`} className={attack ? 'ar-lunge' : ''}>
            <div key={`h${hit}`} className={`relative ${hit ? 'ar-hit' : ''}`} style={defeated ? { filter: 'grayscale(1) brightness(.45)', transform: 'rotate(-14deg) translateY(12px) scale(.86)' } : undefined}>
              {!defeated && <span aria-hidden="true" className="absolute inset-[6%] rounded-full" style={{ background: `radial-gradient(circle, color-mix(in srgb, ${boss.color} 75%, #fff) 0%, ${boss.color}99 38%, transparent 70%)` }} />}
              <span className="relative block"><BossArt art={boss.art} color={boss.color} size={196} phase={defeated ? 1 : p.phase} /></span>
              {/* one ring for every phase still standing; a phase ending takes its ring with it */}
              {!defeated && Array.from({ length: shields }, (_, i) => <span key={i} aria-hidden="true" className="ar-ring absolute rounded-full" style={{ inset: -4 - i * 11, border: `2.5px solid ${boss.color}`, borderLeftColor: 'transparent', borderRightColor: i % 2 ? boss.color : 'transparent', opacity: 0.85 - i * 0.18, animationDuration: `${14 + i * 6}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }} />)}
            </div>
          </div>
        </div>
        {hit > 0 && (
          <div key={`s${hit}`} aria-hidden="true" className="pointer-events-none">
            {[-19, 19].map((x, i) => <span key={x} className="ar-bolt absolute left-1/2 top-[220px] h-[150px] w-[7px] rounded-full" style={{ marginLeft: x - 3.5, background: `linear-gradient(#fff, ${f1}, transparent)`, animationDelay: `${i * 0.12}s` }} />)}
            <span className="ar-burst absolute left-1/2 top-[170px] -ml-[60px] h-[120px] w-[120px] rounded-full" style={{ background: `radial-gradient(circle, #fff, ${f1} 30%, transparent 68%)` }} />
            <span className="ar-dmg num absolute left-1/2 top-[150px] text-[2rem] font-bold text-gold">-{Math.round(100 / p.target)}%</span>
          </div>
        )}
        {attack > 0 && (
          <div key={`a${attack}`} aria-hidden="true">
            <p className="absolute inset-x-0 top-[112px] text-center text-[0.875rem] font-bold text-[#FFD7DB]">{attackName(boss)}!</p>
            {[-1, 0, 1].map((i) => <span key={i} className="ar-shot absolute left-1/2 top-[240px] -ml-2.5 h-5 w-5 rounded-full" style={{ ['--sx' as string]: `${i * 16}px`, ['--sy' as string]: '112px', animationDelay: `${0.45 + (i + 1) * 0.13}s`, background: `radial-gradient(circle at 35% 35%, #fff, ${boss.color} 55%, transparent 72%)` }} />)}
          </div>
        )}
        <div className="absolute inset-x-0 bottom-[14px] flex justify-center"><div className="sh-hover"><MyShip size={92} thrust={hit ? 'full' : 'idle'} shieldOn={attack > 0} /></div></div>
        <div className="absolute bottom-4 left-4 flex flex-col items-center"><span className="flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-[16px] border border-white/20 bg-[#0d1226]"><MyNova size={66} mood={mood} /></span></div>
        <p className="absolute bottom-6 right-4 max-w-[30%] text-right text-[0.875rem] font-semibold leading-snug">{defeated ? 'It will not trouble you again.' : p.remaining === 1 ? 'One more hit finishes it.' : `${p.remaining} hits left`}{shields > 0 && !defeated && <span className="block text-[0.8125rem] font-medium text-ink2">{shields} {shields === 1 ? 'shield' : 'shields'} up</span>}</p>
      </section>

      <div className="px-4 sm:px-5">
        {boss.description && <p className="text-ink2">{boss.description}</p>}
        {defeated ? (
          <div className="mt-5 flex gap-3"><Button data-tour="replay" className="flex-1" onClick={() => queue([{ type: 'boss', boss }])}>Replay victory</Button><Button variant="secondary" className="flex-1" onClick={() => nav('/bosses')}>Next expedition</Button></div>
        ) : (
          <section aria-label="Your attacks" className="mt-6">
            <h2 className="text-[1.0625rem] font-bold">Fire with a mission</h2>
            <p className="text-[0.8125rem] text-ink3">{objectiveText(o, skill?.name)}. {o.type === 'streak' ? 'Each active day in a row is one hit.' : 'Each one you finish is one hit.'}</p>
            {weapons.length ? <div className="rows mt-1">{weapons.slice(0, 6).map((v) => <QuestCard key={v.quest.id} view={v} />)}</div> : (
              <p className="mt-3 text-ink2">{o.type === 'streak' && s.completions.some((c) => c.date === today) ? 'Today’s hit has landed. Come back tomorrow for the next.' : 'No mission is ready to swing. Pick up a new one.'}</p>
            )}
            <div className="mt-3 flex gap-3"><Button variant="secondary" className="flex-1" onClick={() => openQuest({ skillId })}><Plus size={18} />New mission</Button><Button variant="secondary" className="flex-1" onClick={() => nav('/discover')}><Compass size={18} />Library</Button></div>
          </section>
        )}
        <section aria-label="Rewards" className="mt-8">
          <h2 className="mb-2 text-[1.0625rem] font-bold">{defeated ? 'Won' : 'What you win'}</h2>
          <div className="flex items-center gap-5">
            <p className="num text-[1.25rem] font-bold text-gold">+{boss.xpReward} XP<span className="block text-[0.8125rem] font-medium text-ink3">{DIFFICULTY_BOSS[boss.difficulty ?? 'normal'].label} difficulty</span></p>
            {drops.map((d) => <div key={d.id} className="flex flex-col items-center"><span aria-hidden="true"><ItemPreview item={d} size={64} /></span><span className="mt-1 text-[0.75rem] font-semibold">{d.slot === 'title' ? 'Title' : d.name}{owns(s, d.id) && <span className="text-emerald"> ✓</span>}</span></div>)}
          </div>
        </section>
        {hits.length > 0 && (
          <section aria-label="Battle log" className="mt-8">
            <h2 className="text-[1.0625rem] font-bold">Battle log</h2>
            <ol className="rows">{hits.slice(0, 12).map((c) => <li key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-[0.875rem]"><span className="min-w-0 truncate">{c.questTitle}</span><span className="shrink-0 text-ink3">{formatDayLabel(c.date, today)}</span></li>)}</ol>
          </section>
        )}
      </div>
      <ConfirmDialog open={del} title={`Remove ${boss.name}?`} body={defeated ? 'Its XP reward is removed with it. Items you won stay yours.' : 'The fight ends here. Your mission history is untouched.'} confirmLabel="Remove" onCancel={() => setDel(false)} onConfirm={() => { s.deleteBoss(boss.id); setDel(false); nav('/bosses', { replace: true }) }} />
    </main>
  )
}
