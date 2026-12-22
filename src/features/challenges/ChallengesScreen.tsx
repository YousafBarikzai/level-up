import { useState } from 'react'
import { ClipboardPaste, Image as ImageIcon, Link2, Plus, Share2, ShieldAlert, Swords, Trash2, Trophy, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { QuestHub } from '../../components/ui/QuestHub'
import { Sheet } from '../../components/ui/Sheet'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { AscentBar } from '../../components/ui/Progress'
import { Icon } from '../../components/ui/Icon'
import { Button, Field, IconButton, Segmented, inputCls } from '../../components/ui/primitives'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useToday } from '../../hooks/useToday'
import { CHALLENGE_TEMPLATES, challengeProgress, challengeStatus, challengeUrl, codeTransport, extractCode, standings, teamTotal, type ChallengeTemplate } from '../../domain/challenges'
import { categoryByKey, skillForCategory, type CategoryKey } from '../../domain/library'
import type { Challenge } from '../../domain/types'
import { outcomeMessage, shareText } from '../../lib/share'
import { challengeCardSvg } from '../../lib/shareCard'
import { ShareSheet, useCardLook } from '../share/ShareSheet'
import { SkillPick } from '../campaigns/CampaignsScreen'

export function SelfReportedNote({ compact }: { compact?: boolean }) {
  return (
    <div className="flex gap-2.5 rounded-[14px] border border-line-strong bg-s2 p-3 text-[0.8125rem] text-ink2" role="note">
      <ShieldAlert size={18} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
      <p>
        <b className="text-ink">Peer-to-peer and self-reported.</b>{' '}
        {compact ? 'Friends’ numbers are typed in from their shared result codes. They are not verified.'
          : 'Challenges travel as links or codes between phones. Friends’ results are reported by them and not verified. Live multiplayer and real leaderboards are planned for a later version.'}
      </p>
    </div>
  )
}

export function ChallengesScreen() {
  const challenges = useGameStore((s) => s.challenges)
  const completions = useGameStore((s) => s.completions)
  const today = useToday()
  const [create, setCreate] = useState<ChallengeTemplate | 'blank' | null>(null)
  const [join, setJoin] = useState(false)
  const list = Object.values(challenges).map((c) => ({ c, st: challengeStatus(c, challengeProgress(c, completions, today)) })).sort((a, b) => b.c.createdAt.localeCompare(a.c.createdAt))
  const live = list.filter((x) => x.st === 'active'), past = list.filter((x) => x.st !== 'active')
  const trophies = past.filter((x) => x.st === 'won').length
  return (
    <Screen title="Missions" right={<Button className="-mr-1 !h-10 !px-3" onClick={() => setCreate('blank')}><Plus size={18} /> New</Button>}>
      <QuestHub />
      <div className="flex items-center gap-3">
        <p className="flex-1 text-[0.875rem] text-ink2">{list.length ? 'Challenge a friend by link, or join with their code.' : 'No challenges yet. Pick one below and send the link to a friend.'}</p>
        <Button variant="secondary" className="whitespace-nowrap !px-3.5" onClick={() => setJoin(true)}><ClipboardPaste size={17} /> Join by code</Button>
      </div>
      {live.length > 0 && <section aria-label="Active challenges" className="mt-6 space-y-5" aria-live="polite">{live.map(({ c }) => <ChallengeCard key={c.id} c={c} />)}</section>}
      <section aria-label="Challenge ideas" className="mt-8">
        <h2 className="mb-1 text-[1.0625rem] font-bold">Start one</h2>
        <ul className="rows">
          {CHALLENGE_TEMPLATES.map((t) => (
            <li key={t.title}><button type="button" onClick={() => setCreate(t)} className="press flex min-h-[64px] w-full items-center gap-4 py-2 text-left">
              <span className="flex w-8 justify-center" style={{ color: categoryByKey[t.cat as CategoryKey].color }}><Icon name={t.icon} size={24} strokeWidth={1.7} /></span>
              <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{t.title}</span><span className="num text-[0.8125rem] text-ink3">{t.target} missions in {t.days} days</span></span>
              <span className="flex items-center gap-1 text-[0.75rem] font-semibold text-ink2">{t.mode === 'team' ? <><Users size={14} />Team</> : <><Swords size={14} />Versus</>}</span>
            </button></li>
          ))}
        </ul>
      </section>
      {past.length > 0 && (
        <section aria-label="Challenge history" className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 text-[1.0625rem] font-bold">History {trophies > 0 && <span className="num flex items-center gap-1 text-[0.8125rem] text-gold"><Trophy size={15} />{trophies}</span>}</h2>
          <div className="space-y-5">{past.map(({ c }) => <ChallengeCard key={c.id} c={c} />)}</div>
        </section>
      )}
      <div className="mt-8"><SelfReportedNote /></div>
      {create && <CreateChallenge template={create === 'blank' ? undefined : create} onClose={() => setCreate(null)} />}
      <JoinSheet open={join} onClose={() => setJoin(false)} />
    </Screen>
  )
}

function ChallengeCard({ c }: { c: Challenge }) {
  const completions = useGameStore((s) => s.completions)
  const name = useGameStore((s) => s.profile?.name ?? 'Me')
  const sample = useGameStore((s) => s.mode === 'showcase')
  const del = useGameStore((s) => s.deleteChallenge)
  const addResult = useGameStore((s) => s.addChallengeResult)
  const toast = useUiStore((s) => s.pushToast)
  const look = useCardLook()
  const today = useToday()
  const p = challengeProgress(c, completions, today)
  const status = challengeStatus(c, p)
  const team = c.mode === 'team'
  const total = teamTotal(c, p.completions)
  const rows = standings(c, { name, progress: p })
  const [paste, setPaste] = useState(false)
  const [card, setCard] = useState(false)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState(false)

  const notify = (o: Parameters<typeof outcomeMessage>[0]) => { const m = outcomeMessage(o); if (m) toast({ kind: o === 'failed' ? 'error' : 'info', title: m }, 2600) }
  const inviteUrl = challengeUrl(codeTransport.encodeChallenge(c))
  const inviteText = team ? `Join my team: ${c.title}. ${c.target} missions together in ${c.days} days on Level Up:` : `I challenge you: ${c.title}. Reach ${c.target} in ${c.days} days. Join in Level Up:`
  const invite = () => shareText({ title: `Level Up challenge: ${c.title}`, text: inviteText, url: inviteUrl }).then(notify)
  const shareResult = () => shareText({ title: `My result: ${c.title}`, text: `${name}: ${p.completions}${team ? ` towards ${c.target}` : `/${c.target}`} on "${c.title}" (self-reported).`, url: challengeUrl(codeTransport.encodeResult(c, name, p.completions, p.xp)) }).then(notify)
  const addFriend = () => {
    const r = codeTransport.decodeResult(extractCode(code))
    if (!r) return setErr('That is not a result code. Ask your friend to share their result again.')
    if (r.id !== c.id) return setErr('This result belongs to a different challenge.')
    addResult(c.id, { name: r.name, completions: r.completions, target: r.target, xp: r.xp })
    toast({ kind: 'info', title: `${r.name}'s result added`, subtitle: 'Self-reported' }, 2800)
    setCode(''); setErr(''); setPaste(false)
  }
  const accent = status === 'won' ? 'var(--color-gold)' : status === 'ended' ? 'rgba(255,255,255,.16)' : team ? 'var(--color-emerald)' : 'var(--color-violet-soft)'
  const shares = team ? rows.filter((r) => r.completions > 0) : []

  return (
    <article className="facet" style={{ ['--facet-line' as string]: accent }} aria-label={`Challenge ${c.title}`}>
      <div className="p-4 pl-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[1.0625rem] font-bold leading-tight">{c.title}</h3>
          <p className="mt-1 text-[0.8125rem] text-ink2">{status === 'won' ? <span className="font-semibold text-gold">Target reached</span> : status === 'ended' ? 'Finished' : `${p.daysLeft} day${p.daysLeft === 1 ? '' : 's'} left`}, {c.skillName.toLowerCase()}{c.role === 'guest' ? `, from ${c.creator}` : ''}</p>
        </div>
        {status === 'won' ? <Trophy size={34} strokeWidth={1.5} className="shrink-0 text-gold" /> : <span className="flex shrink-0 items-center gap-1 text-[0.75rem] font-semibold text-ink2">{team ? <Users size={14} /> : <Swords size={14} />}{team ? 'Team' : 'Versus'}</span>}
      </div>

      {team ? (
        <div className="mt-3">
          <p className="num text-[1.5rem] font-bold leading-none">{total}<span className="text-[1rem] text-ink3"> / {c.target} together</span></p>
          <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-[4px] bg-white/10" role="img" aria-label={`Team total ${total} of ${c.target}`}>{shares.map((r) => <span key={r.id} style={{ width: `${(r.completions / Math.max(c.target, total)) * 100}%`, background: r.me ? 'var(--color-gold)' : 'var(--color-emerald)' }} />)}</div>
        </div>
      ) : null}
      <ul className="mt-4 space-y-3" aria-label={`${team ? 'Contributions' : 'Standings'} (self-reported)`}>
        {rows.map((r, i) => (
          <li key={r.id} className="text-[0.875rem]">
            <div className="flex items-center gap-2">
              {!team && <span className="num w-4 font-bold text-ink3">{i + 1}</span>}
              <span className="min-w-0 flex-1 truncate font-semibold">{r.me ? `${r.name} (you)` : r.name}{r.selfReported && <span className="font-normal text-ink3"> self-reported</span>}</span>
              <span className="num font-bold">{r.completions}{!team && <span className="text-ink3">/{c.target}</span>}</span>
            </div>
            {!team && <div className="mt-1.5 pl-6"><AscentBar size="sm" value={Math.min(1, r.completions / c.target)} color={r.me ? 'var(--color-gold)' : '#8A75F5'} label={`${r.name}, ${r.completions} of ${c.target}`} /></div>}
          </li>
        ))}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {status === 'active' ? <Button className="whitespace-nowrap !px-3" onClick={invite}><Share2 size={17} /> Invite</Button> : <Button className="whitespace-nowrap !px-3" onClick={() => setCard(true)}><ImageIcon size={17} /> Result card</Button>}
        <Button variant="secondary" className="whitespace-nowrap !px-3" onClick={shareResult}><Link2 size={17} /> Share result</Button>
      </div>
      <div className="-mb-2 mt-1 flex items-center">
        <button type="button" className="press flex h-11 items-center gap-1.5 pr-3 text-[0.8125rem] font-semibold text-violet-soft" onClick={() => setPaste(true)}><Users size={16} />Add friend result</button>
        {status === 'active' && <button type="button" className="press flex h-11 items-center gap-1.5 px-2 text-[0.8125rem] font-semibold text-violet-soft" onClick={() => setCard(true)}><ImageIcon size={16} />Card</button>}
        <span className="flex-1" /><IconButton label="Delete challenge" className="-mr-2" onClick={() => setConfirm(true)}><Trash2 size={17} /></IconButton>
      </div>
      </div>

      {card && <ShareSheet title={c.title} file="level-up-challenge.png" url={inviteUrl} text={inviteText} alt={`Challenge card: ${c.title}`} onClose={() => setCard(false)}
        svg={challengeCardSvg({ look, title: c.title, skill: c.skillName, target: c.target, days: c.days, creator: c.creator, team, rows: rows.map((r) => ({ name: r.name, value: r.completions, me: r.me })), sample })} />}
      <Sheet open={paste} onClose={() => setPaste(false)} title="Add a friend’s result" footer={<Button size="lg" full onClick={addFriend} disabled={!code.trim()}>Add result</Button>}>
        <div className="space-y-3">
          <SelfReportedNote compact />
          <Field label="Result link or code" error={err}>{(id) => <textarea id={id} rows={3} className={`${inputCls} h-auto py-3`} value={code} placeholder="Paste the link your friend sent" onChange={(e) => { setCode(e.target.value); setErr('') }} />}</Field>
        </div>
      </Sheet>
      <ConfirmDialog open={confirm} title="Delete this challenge?" body="Your missions and XP are not affected. Friends keep their own copies." confirmLabel="Delete"
        onCancel={() => setConfirm(false)} onConfirm={() => { del(c.id); setConfirm(false) }} />
    </article>
  )
}

function CreateChallenge({ template: t, onClose }: { template?: ChallengeTemplate; onClose: () => void }) {
  const add = useGameStore((s) => s.addChallenge)
  const skills = Object.values(useGameStore((s) => s.skills)).filter((s) => !s.archived)
  const toast = useUiStore((s) => s.pushToast)
  const [title, setTitle] = useState(t?.title ?? '')
  const [skillId, setSkillId] = useState(() => (t ? skillForCategory(t.cat as CategoryKey, skills)?.id ?? '' : ''))
  const [mode, setMode] = useState<'versus' | 'team'>(t?.mode ?? 'versus')
  const [target, setTarget] = useState(t?.target ?? 10)
  const [days, setDays] = useState(t?.days ?? 7)
  const [err, setErr] = useState('')
  const save = () => {
    if (!title.trim()) return setErr('Name your challenge')
    const sk = skills.find((s) => s.id === skillId)
    add({ title, skillName: sk?.name ?? 'Any skill', skillId: sk?.id, target: Math.max(1, Math.min(999, target || 1)), days: Math.max(1, Math.min(365, days || 1)), mode })
    toast({ kind: 'info', title: 'Challenge created', subtitle: 'Tap Invite to send it to a friend' }, 3200)
    onClose()
  }
  return (
    <Sheet open onClose={onClose} title="New challenge" footer={<Button size="lg" full onClick={save}>Create challenge</Button>}>
      <div className="space-y-5 pb-2">
        <Field label="Title" error={err}>{(id) => <input id={id} className={inputCls} value={title} maxLength={60} placeholder="e.g. 10 revision sessions in a week" onChange={(e) => { setTitle(e.target.value); setErr('') }} />}</Field>
        <div>
          <Segmented label="Mode" value={mode} onChange={setMode} options={[{ value: 'versus', label: 'Versus' }, { value: 'team', label: 'Team' }]} />
          <p className="mt-2 text-[0.8125rem] text-ink2">{mode === 'versus' ? 'Everyone races to the same target.' : 'Everyone adds to one shared target.'}</p>
        </div>
        <SkillPick label="Which missions count?" value={skillId} onChange={setSkillId} none="Any skill" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target (missions)">{(id) => <input id={id} type="number" inputMode="numeric" min={1} max={999} className={inputCls} value={target || ''} onChange={(e) => setTarget(Number(e.target.value))} />}</Field>
          <Field label="Duration (days)">{(id) => <input id={id} type="number" inputMode="numeric" min={1} max={365} className={inputCls} value={days || ''} onChange={(e) => setDays(Number(e.target.value))} />}</Field>
        </div>
      </div>
    </Sheet>
  )
}

function JoinSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const go = () => {
    const c = extractCode(code)
    const kind = c.startsWith('LU1R.') ? 'r' : c.startsWith('LU1.') ? 'c' : null
    const ok = kind === 'r' ? codeTransport.decodeResult(c) : kind === 'c' ? codeTransport.decodeChallenge(c) : null
    if (!kind || !ok) return setErr('That code does not look right. Paste the whole link or code.')
    setCode(''); setErr(''); onClose(); nav(`/${kind}/${c}`)
  }
  return (
    <Sheet open={open} onClose={onClose} title="Join with a code" footer={<Button size="lg" full onClick={go} disabled={!code.trim()}>Continue</Button>}>
      <Field label="Challenge or result link" error={err} hint="Paste the link or the code that starts with LU1.">
        {(id) => <textarea id={id} rows={3} className={`${inputCls} h-auto py-3`} value={code} onChange={(e) => { setCode(e.target.value); setErr('') }} />}
      </Field>
    </Sheet>
  )
}

