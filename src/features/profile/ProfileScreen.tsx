import { useMemo, useState } from 'react'
import { ChevronRight, Palette, Pencil, Presentation, Share2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { Scene } from '../../components/art/Scene'
import { sceneGround } from '../../components/art/scenes'
import { MyNova } from '../../components/fx/Nova'
import { AscentBar, LevelCrest } from '../../components/ui/Progress'
import { FramedAvatar, Nameplate, usePlayerLook } from '../../components/ui/PlayerParts'
import { Button, SectionHeader } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { MilestoneBadge } from '../milestones/MilestoneBadge'
import { ShareStatsSheet } from '../share/ShareStatsSheet'
import { EditProfileSheet } from './EditProfile'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { skillXpMap, totalXp } from '../../domain/progress'
import { SKILL_MILESTONES } from '../../domain/skillpath'
import { defeatedBossIds } from '../../domain/bosses'
import { chartedRegions, REGIONS } from '../../domain/map'
import { isMilestoneLevel, levelFromXp } from '../../domain/levels'
import { longestStreak } from '../../domain/streaks'
import { MILESTONES, unlockedMilestones } from '../../domain/milestones'

export function ProfileScreen() {
  const state = useGameStore()
  const { profile, completions, skills } = state
  const toast = useUiStore((s) => s.pushToast)
  const [editing, setEditing] = useState(false)
  const [sharing, setSharing] = useState(false)
  const me = usePlayerLook()

  const xp = totalXp(state)
  const info = useMemo(() => levelFromXp(xp), [xp])
  const unlocked = unlockedMilestones(state)
  const sx = skillXpMap(completions)
  const fav = Object.values(skills).sort((a, b) => (sx[b.id] ?? 0) - (sx[a.id] ?? 0))[0]
  const beaten = defeatedBossIds(state).length
  if (!profile) return null

  return (
    <Screen title="Profile" right={<button type="button" onClick={() => setEditing(true)} className="press flex h-11 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold text-violet-soft"><Pencil size={16} /> Edit</button>}>
      <section aria-label="Player card" className="relative h-[268px] overflow-hidden rounded-[20px]" style={{ background: sceneGround(me.bg) }}>
        <div className="absolute inset-0"><Scene name={me.bg} drift={false} /></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
        <div className="absolute right-3 top-9"><MyNova size={124} mood="proud" /></div>
        <div className="absolute inset-x-4 bottom-4">
          <FramedAvatar icon={me.icon} color={me.color} frame={me.frame} emblem={me.emblem} size={96} />
          <div className="mt-3 flex items-end justify-between gap-3">
            <div className="min-w-0"><Nameplate plate={me.plate} className="text-[1.375rem] font-bold leading-tight">{me.name}</Nameplate><p className="num mt-1 text-[0.9375rem] font-semibold text-gold">{me.titleOf(info.level)}</p></div>
            <LevelCrest level={info.level} size={60} gold={isMilestoneLevel(info.level)} />
          </div>
          <div className="mt-3"><AscentBar value={info.progress} size="lg" skin={me.xpbar} label={`Level ${info.level} progress`} /></div>
        </div>
      </section>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Link to="/studio" className="press inline-flex h-11 items-center justify-center gap-2 rounded-[14px] bg-violet font-semibold text-white"><Palette size={17} /> Customise</Link>
        <Button variant="secondary" onClick={() => setSharing(true)}><Share2 size={17} /> Share stats</Button>
      </div>
      <nav aria-label="Profile sections" className="rows mt-4">
        {([['/skills', 'Hexagon', 'Skills', `${Object.values(skills).filter((k) => !k.archived).length} growing`], ['/activity', 'ChartNoAxesColumn', 'Statistics and history', `${completions.length.toLocaleString('en-GB')} missions`], ['/settings', 'Settings', 'Settings and backup', ''], ['/plus', 'Crown', 'Plus preview', '']] as const).map(([to, icon, label, note]) => (
          <Link key={to} to={to} className="press flex min-h-[56px] items-center gap-4"><Icon name={icon} size={22} strokeWidth={1.8} className={to === '/plus' ? 'text-gold' : 'text-violet-soft'} /><span className="flex-1 font-semibold">{label}</span><span className="text-[0.8125rem] text-ink2">{note}</span><ChevronRight size={18} className="text-ink3" /></Link>
        ))}
        <button type="button" onClick={() => { state.enterShowcase(); toast({ kind: 'info', title: 'Showcase Mode', subtitle: 'Sample data. Your real progress is untouched.' }, 3500) }} className="press flex min-h-[56px] w-full items-center gap-4 text-left"><Presentation size={22} strokeWidth={1.8} className="text-violet-soft" aria-hidden="true" /><span className="flex-1 font-semibold">Showcase Mode</span><span className="text-[0.8125rem] text-ink2">Demo</span><ChevronRight size={18} className="text-ink3" aria-hidden="true" /></button>
      </nav>
      <dl className="rows mt-4">
        {([['Total XP', xp.toLocaleString('en-GB')], ['Favourite skill', fav && (sx[fav.id] ?? 0) > 0 ? fav.name : 'Not yet'], ['Longest streak', `${longestStreak(completions, state.restDays)} days`], ['Missions completed', completions.length.toLocaleString('en-GB')], ['Bosses defeated', beaten], ['Worlds discovered', `${state.discovered.length} of ${REGIONS.length}`], ['Worlds charted', chartedRegions(state).length]] as const).map(([l, v]) => (
          <div key={l} className="flex items-baseline justify-between gap-4 py-3"><dt className="text-ink2">{l}</dt><dd className="min-w-0 truncate font-bold">{v}</dd></div>
        ))}
      </dl>

      {state.seenBadges.length > 0 && (
        <section className="mt-7" aria-label="Skill badges">
          <SectionHeader title="Skill badges" />
          <ul tabIndex={0} aria-label="Skill badges earned" className="hscroll scroll-px-4 -mx-4 flex gap-2.5 px-4 pb-1">
            {state.seenBadges.map((id) => {
              const [, sid, lv] = id.split(':')
              const sk = skills[sid]
              const m = SKILL_MILESTONES.find((x) => x.level === Number(lv))
              if (!sk || !m) return null
              return (
                <li key={id} className="flex w-[104px] shrink-0 snap-start flex-col items-center gap-1.5 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[12px]" style={{ background: `${sk.color}22`, color: sk.color, border: `1.5px solid ${sk.color}` }}><Icon name={sk.icon} size={22} /></span>
                  <span className="w-full truncate text-[0.8125rem] font-semibold">{sk.name}</span>
                  <span className="text-[0.75rem] font-semibold text-gold">{m.title}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="mt-7" aria-label="Milestones">
        <SectionHeader title={`Milestones, ${unlocked.length} of ${MILESTONES.length}`} />
        <div className="grid grid-cols-3 gap-3">
          {MILESTONES.map((m) => <MilestoneBadge key={m.id} def={m} unlocked={unlocked.includes(m.id)} state={state} />)}
        </div>
      </section>

      <EditProfileSheet open={editing} onClose={() => setEditing(false)} />
      {sharing && <ShareStatsSheet onClose={() => setSharing(false)} />}

    </Screen>
  )
}
