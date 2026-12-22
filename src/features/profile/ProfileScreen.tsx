import { useMemo, useRef, useState } from 'react'
import { Download, Palette, Pencil, Presentation, RotateCcw, Share2, Smartphone, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { Scene } from '../../components/art/Scene'
import { sceneGround } from '../../components/art/scenes'
import { MyNova } from '../../components/fx/Nova'
import { AscentBar, LevelCrest } from '../../components/ui/Progress'
import { FramedAvatar, Nameplate, usePlayerLook } from '../../components/ui/PlayerParts'
import { Button, Field, SectionHeader, Segmented, Switch, inputCls } from '../../components/ui/primitives'
import { Sheet } from '../../components/ui/Sheet'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Icon } from '../../components/ui/Icon'
import { MilestoneBadge } from '../milestones/MilestoneBadge'
import { ShareStatsSheet } from '../share/ShareStatsSheet'
import { EditProfileSheet } from './EditProfile'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { skillXpMap, totalXp } from '../../domain/progress'
import { SKILL_MILESTONES } from '../../domain/skillpath'
import { defeatedBossIds } from '../../domain/bosses'
import { chartedRegions } from '../../domain/map'
import { isMilestoneLevel, levelFromXp } from '../../domain/levels'
import { longestStreak } from '../../domain/streaks'
import { MILESTONES, unlockedMilestones } from '../../domain/milestones'
import { toLocalDate } from '../../domain/dates'

export function ProfileScreen() {
  const state = useGameStore()
  const { profile, completions, skills } = state
  const toast = useUiStore((s) => s.pushToast)
  const install = useInstallPrompt()
  const fileRef = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetText, setResetText] = useState('')
  const [importErr, setImportErr] = useState('')
  const [showHowTo, setShowHowTo] = useState(false)
  const [sharing, setSharing] = useState(false)
  const me = usePlayerLook()

  const xp = totalXp(state)
  const info = useMemo(() => levelFromXp(xp), [xp])
  const unlocked = unlockedMilestones(state)
  const sx = skillXpMap(completions)
  const fav = Object.values(skills).sort((a, b) => (sx[b.id] ?? 0) - (sx[a.id] ?? 0))[0]
  const beaten = defeatedBossIds(state).length
  if (!profile) return null
  const s = profile.settings

  const exportData = () => {
    const blob = new Blob([state.exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `level-up-backup-${toLocalDate()}.json`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    toast({ kind: 'info', title: 'Backup downloaded', subtitle: 'Keep it somewhere safe' }, 3000)
  }
  const onImport = async (f?: File) => {
    if (!f) return
    try { state.importJson(await f.text()); setImportErr(''); toast({ kind: 'info', title: 'Backup restored' }, 3000) }
    catch (e) { const m = e instanceof Error ? e.message : 'Invalid file'; setImportErr(m); toast({ kind: 'error', title: 'Could not import', subtitle: m }, 4000) }
    if (fileRef.current) fileRef.current.value = ''
  }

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
      <nav aria-label="Your things" className="mt-5 grid grid-cols-4">
        {([['/nova', 'Shirt', 'Wardrobe', 0], ['/inventory', 'Backpack', 'Items', state.fresh.length], ['/shop', 'Store', 'Shop', 0], ['/plus', 'Crown', 'Plus preview', 0]] as const).map(([to, icon, label, n]) => (
          <Link key={to} to={to} className="press relative flex min-h-16 flex-col items-center justify-center gap-1.5 text-center text-[0.75rem] font-semibold text-ink2">
            <Icon name={icon} size={24} strokeWidth={1.7} className={to === '/plus' ? 'text-gold' : 'text-violet-soft'} />{label}
            {n > 0 && <span role="img" aria-label={`${n} new`} className="num absolute right-3 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[0.6875rem] font-bold text-bg">{n}</span>}
          </Link>
        ))}
      </nav>
      <dl className="rows mt-4">
        {([['Total XP', xp.toLocaleString('en-GB')], ['Favourite skill', fav && (sx[fav.id] ?? 0) > 0 ? fav.name : 'Not yet'], ['Longest streak', `${longestStreak(completions, state.restDays)} days`], ['Quests completed', completions.length.toLocaleString('en-GB')], ['Bosses defeated', beaten], ['Regions charted', chartedRegions(state).length]] as const).map(([l, v]) => (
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

      <section className="mt-7" aria-label="Settings">
        <SectionHeader title="Settings" />
        <div className="rows">
          <Row label="Week starts on">
            <div className="w-40"><Segmented label="Week starts on" value={String(s.weekStartsOn) as '0' | '1'} onChange={(v) => state.updateSettings({ weekStartsOn: Number(v) as 0 | 1 })} options={[{ value: '1', label: 'Mon' }, { value: '0', label: 'Sun' }]} /></div>
          </Row>
          <Row label="Haptics"><Switch label="Haptics" checked={s.haptics} onChange={(v) => state.updateSettings({ haptics: v })} /></Row>
          <Row label="Reduce motion" sub={s.reducedMotion === 'system' ? 'Following your phone setting' : undefined}>
            <div className="w-44"><Segmented label="Reduce motion" value={s.reducedMotion} onChange={(v) => state.updateSettings({ reducedMotion: v })} options={[{ value: 'system', label: 'Auto' }, { value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} /></div>
          </Row>
        </div>
      </section>

      <section className="mt-7" aria-label="Data">
        <SectionHeader title="App & data" />
        <div className="space-y-2.5">
          {!install.standalone && (
            <Button variant="secondary" full onClick={() => (install.canPrompt ? install.prompt() : setShowHowTo(true))}>
              <Smartphone size={18} /> Install app on home screen
            </Button>
          )}
          <Button variant="secondary" full onClick={() => { state.enterShowcase(); toast({ kind: 'info', title: 'Showcase Mode', subtitle: 'Sample data. Your real progress is untouched.' }, 3500) }}><Presentation size={18} /> Showcase Mode (demo)</Button>
          <Button variant="secondary" full onClick={exportData}><Download size={18} /> Export backup</Button>
          <Button variant="secondary" full onClick={() => fileRef.current?.click()}><Upload size={18} /> Import backup</Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => onImport(e.target.files?.[0])} aria-label="Choose backup file" />
          {importErr && <p role="alert" className="text-[0.8125rem] text-danger">{importErr}</p>}
          <Button variant="danger" full onClick={() => { setResetText(''); setResetOpen(true) }}><RotateCcw size={18} /> Reset all data</Button>
        </div>
        <p className="mt-4 text-center text-[0.75rem] text-ink3">Level Up 3.0 Odyssey · Your data is stored on this device only</p>
      </section>

      <EditProfileSheet open={editing} onClose={() => setEditing(false)} />
      {sharing && <ShareStatsSheet onClose={() => setSharing(false)} />}

      <ConfirmDialog
        open={resetOpen} title="Reset everything?" confirmLabel="Erase all data"
        confirmDisabled={resetText !== 'RESET'}
        body="This permanently deletes your profile, skills, quests and history from this device. Export a backup first if you might want it back."
        onCancel={() => setResetOpen(false)}
        onConfirm={() => { setResetOpen(false); state.resetAll() }}
      >
        <div className="mt-4"><Field label="Type RESET to confirm">{(id) => <input id={id} className={inputCls} value={resetText} autoCapitalize="characters" onChange={(e) => setResetText(e.target.value)} />}</Field></div>
      </ConfirmDialog>

      <Sheet open={showHowTo} onClose={() => setShowHowTo(false)} title="Install Level Up" footer={<Button size="lg" full onClick={() => setShowHowTo(false)}>Got it</Button>}>
        <ol className="list-decimal space-y-2 pl-5 pb-2 text-ink2">
          <li>Open Level Up in <b className="text-ink">Chrome</b> or <b className="text-ink">Samsung Internet</b>.</li>
          <li>Tap the menu (⋮ in Chrome, ☰ in Samsung Internet).</li>
          <li>Choose <b className="text-ink">Add to Home screen</b> or <b className="text-ink">Install app</b>.</li>
          <li>Confirm. Level Up now opens full-screen from your home screen and works offline.</li>
        </ol>
      </Sheet>
    </Screen>
  )
}

function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 py-2.5">
      <div className="min-w-0"><p className="font-medium">{label}</p>{sub && <p className="text-[0.75rem] text-ink3">{sub}</p>}</div>
      {children}
    </div>
  )
}
