import { useMemo, useRef, useState } from 'react'
import { Download, Upload, RotateCcw, Smartphone, Pencil, Share2, Palette, Sparkles, Presentation } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Nova } from '../../components/fx/Nova'
import { ShareStatsSheet } from './ShareStatsSheet'
import { AppearanceSheet } from './AppearanceSheet'
import { novaStage } from '../../domain/cosmetics'
import { skillXpMap, totalXp } from '../../domain/progress'
import { SKILL_MILESTONES } from '../../domain/skillpath'
import { bossProgress } from '../../domain/bosses'
import { Screen } from '../../components/ui/Screen'
import { Avatar } from '../../components/ui/Avatar'
import { LevelCrest } from '../../components/ui/Progress'
import { Button, Field, SectionHeader, Segmented, StatTile, Switch, inputCls } from '../../components/ui/primitives'
import { Sheet } from '../../components/ui/Sheet'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Icon } from '../../components/ui/Icon'
import { onColor } from '../../components/ui/color'
import { ColorPicker } from '../../components/ui/Pickers'
import { MilestoneBadge } from '../milestones/MilestoneBadge'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { isMilestoneLevel, levelFromXp, rankForLevel } from '../../domain/levels'
import { longestStreak } from '../../domain/streaks'
import { MILESTONES, unlockedMilestones } from '../../domain/milestones'
import { AVATAR_ICONS } from '../../domain/presets'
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
  const [looks, setLooks] = useState(false)

  const xp = totalXp(state)
  const info = useMemo(() => levelFromXp(xp), [xp])
  const unlocked = unlockedMilestones(state)
  const sx = skillXpMap(completions)
  const fav = Object.values(skills).sort((a, b) => (sx[b.id] ?? 0) - (sx[a.id] ?? 0))[0]
  const stage = novaStage(info.level)
  const beaten = Object.values(state.bosses).filter((b) => bossProgress(b, state).defeated).length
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
      <section className="card relative overflow-hidden p-4" aria-label="Player card">
        <div className="flex items-center gap-4">
          <Avatar icon={profile.avatarIcon} color={profile.avatarColor} size={64} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[1.25rem] font-bold leading-tight">{profile.name}</p>
            <p className="micro mt-1 !text-gold">{rankForLevel(info.level)}</p>
            <p className="num mt-1 text-[0.8125rem] text-ink2">{xp.toLocaleString()} XP total</p>
          </div>
          <LevelCrest level={info.level} size={64} gold={isMilestoneLevel(info.level)} />
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-[14px] bg-s2 p-2.5">
          <Nova size={52} stage={stage.stage} skin={state.cosmetics.nova} mood="proud" />
          <div className="min-w-0 flex-1">
            <p className="text-[0.8125rem] text-ink3">Companion</p>
            <p className="font-semibold leading-tight">Nova · {stage.name}</p>
          </div>
          <Button variant="secondary" className="!h-10" onClick={() => setLooks(true)}><Palette size={16} /> Look</Button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Button onClick={() => setSharing(true)}><Share2 size={17} /> Share stats</Button>
          <Link to="/plus" className="press inline-flex h-11 items-center justify-center gap-2 rounded-[14px] border border-gold/40 bg-gold/10 text-[0.9375rem] font-semibold text-gold"><Sparkles size={17} /> Plus preview</Link>
        </div>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <StatTile icon={<Icon name="Star" />} tint="var(--color-gold)" value={fav && (sx[fav.id] ?? 0) > 0 ? fav.name : '—'} label="favourite skill" />
        <StatTile icon={<Icon name="Flame" />} tint="var(--color-gold)" value={longestStreak(completions)} label="longest streak" />
        <StatTile icon={<Icon name="CheckCheck" />} value={completions.length} label="quests completed" />
        <StatTile icon={<Icon name="Sword" />} tint="#FF8E99" value={beaten} label="bosses defeated" />
      </div>

      {state.seenBadges.length > 0 && (
        <section className="mt-7" aria-label="Skill badges">
          <SectionHeader title={`Skill badges · ${state.seenBadges.length}`} />
          <ul className="hscroll scroll-px-4 -mx-4 flex gap-2.5 px-4 pb-1">
            {state.seenBadges.map((id) => {
              const [, sid, lv] = id.split(':')
              const sk = skills[sid]
              const m = SKILL_MILESTONES.find((x) => x.level === Number(lv))
              if (!sk || !m) return null
              return (
                <li key={id} className="card flex w-[132px] shrink-0 snap-start flex-col items-center gap-1.5 p-3 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[12px]" style={{ background: `${sk.color}22`, color: sk.color, border: `1.5px solid ${sk.color}` }}><Icon name={sk.icon} size={22} /></span>
                  <span className="w-full truncate text-[0.8125rem] font-semibold">{sk.name}</span>
                  <span className="micro !text-gold">{m.title}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="mt-7" aria-label="Milestones">
        <SectionHeader title={`Milestones · ${unlocked.length}/${MILESTONES.length}`} />
        <div className="grid grid-cols-3 gap-3">
          {MILESTONES.map((m) => <MilestoneBadge key={m.id} def={m} unlocked={unlocked.includes(m.id)} state={state} />)}
        </div>
      </section>

      <section className="mt-7" aria-label="Settings">
        <SectionHeader title="Settings" />
        <div className="card divide-y divide-line">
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
        <p className="mt-4 text-center text-[0.75rem] text-ink3">Level Up v2.0 · Your data is stored on this device only</p>
      </section>

      <EditProfileSheet open={editing} onClose={() => setEditing(false)} />
      <ShareStatsSheet open={sharing} onClose={() => setSharing(false)} />
      <AppearanceSheet open={looks} onClose={() => setLooks(false)} />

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
    <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2.5">
      <div className="min-w-0"><p className="font-medium">{label}</p>{sub && <p className="text-[0.75rem] text-ink3">{sub}</p>}</div>
      {children}
    </div>
  )
}

function EditProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useGameStore((s) => s.profile)!
  const update = useGameStore((s) => s.updateProfile)
  const [name, setName] = useState(profile.name)
  const [icon, setIcon] = useState(profile.avatarIcon)
  const [color, setColor] = useState(profile.avatarColor)
  const [err, setErr] = useState('')
  const save = () => { if (!name.trim()) { setErr('Name cannot be empty'); return } update({ name, avatarIcon: icon, avatarColor: color }); onClose() }
  return (
    <Sheet open={open} onClose={onClose} title="Edit profile" footer={<Button size="lg" full onClick={save}>Save</Button>}>
      <div className="space-y-5 pb-2">
        <div className="flex justify-center"><Avatar icon={icon} color={color} size={72} /></div>
        <Field label="Player name" error={err}>{(id) => <input id={id} className={inputCls} value={name} maxLength={24} onChange={(e) => { setName(e.target.value); setErr('') }} />}</Field>
        <AvatarPicker icon={icon} color={color} onIcon={setIcon} />
        <div className="space-y-2"><p className="text-[0.8125rem] font-medium text-ink2">Ring colour</p><ColorPicker value={color} onChange={setColor} /></div>
      </div>
    </Sheet>
  )
}

export function AvatarPicker({ icon, color, onIcon }: { icon: string; color: string; onIcon: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-[0.8125rem] font-medium text-ink2">Avatar</p>
      <div role="radiogroup" aria-label="Avatar" className="grid grid-cols-4 gap-2.5">
        {AVATAR_ICONS.map((n) => (
          <button key={n} type="button" role="radio" aria-checked={icon === n} aria-label={n} onClick={() => onIcon(n)}
            className={`press flex h-14 items-center justify-center rounded-[14px] ${icon === n ? '' : 'bg-s2 text-ink2'}`}
            style={icon === n ? { background: color, color: onColor(color) } : undefined}>
            <Icon name={n} size={24} />
          </button>
        ))}
      </div>
    </div>
  )
}
