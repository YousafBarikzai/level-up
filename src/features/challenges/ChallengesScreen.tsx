import { useMemo, useState } from 'react'
import { Plus, Share2, Trophy, Link2, ShieldAlert, Users, Trash2, ClipboardPaste } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Screen } from '../../components/ui/Screen'
import { QuestHub } from '../../components/ui/QuestHub'
import { Sheet } from '../../components/ui/Sheet'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { AscentBar } from '../../components/ui/Progress'
import { Button, Chip, EmptyState, Field, inputCls } from '../../components/ui/primitives'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useToday } from '../../hooks/useToday'
import { challengeProgress, challengeUrl, codeTransport, extractCode, standings } from '../../domain/challenges'
import type { Challenge } from '../../domain/types'
import { copyText, outcomeMessage, shareText } from '../../lib/share'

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
  const [create, setCreate] = useState(false)
  const [join, setJoin] = useState(false)
  const list = useMemo(() => Object.values(challenges).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [challenges])
  return (
    <Screen title="Quests" right={<Button className="-mr-1 !h-10 !px-3" onClick={() => setCreate(true)}><Plus size={18} /> New</Button>}>
      <QuestHub />
      <SelfReportedNote />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Button variant="secondary" className="whitespace-nowrap !px-3" onClick={() => setCreate(true)}><Trophy size={18} /> Create</Button>
        <Button variant="secondary" className="whitespace-nowrap !px-3" onClick={() => setJoin(true)}><ClipboardPaste size={18} /> Join by code</Button>
      </div>
      <div className="mt-6 space-y-4" aria-live="polite">
        {list.length === 0 ? (
          <div className="card"><EmptyState icon="Trophy" title="No challenges yet" body="Set a target, send the link to a friend, then compare self-reported results."
            action={<Button onClick={() => setCreate(true)}><Plus size={18} /> Create a challenge</Button>} /></div>
        ) : list.map((c) => <ChallengeCard key={c.id} c={c} />)}
      </div>
      <CreateChallenge open={create} onClose={() => setCreate(false)} />
      <JoinSheet open={join} onClose={() => setJoin(false)} />
    </Screen>
  )
}

function ChallengeCard({ c }: { c: Challenge }) {
  const completions = useGameStore((s) => s.completions)
  const name = useGameStore((s) => s.profile?.name ?? 'Me')
  const del = useGameStore((s) => s.deleteChallenge)
  const addResult = useGameStore((s) => s.addChallengeResult)
  const toast = useUiStore((s) => s.pushToast)
  const today = useToday()
  const p = challengeProgress(c, completions, today)
  const rows = standings(c, { name, progress: p })
  const [paste, setPaste] = useState(false)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState(false)

  const notify = (o: Parameters<typeof outcomeMessage>[0]) => { const m = outcomeMessage(o); if (m) toast({ kind: o === 'failed' ? 'error' : 'info', title: m }, 2600) }
  const invite = () => {
    const url = challengeUrl(codeTransport.encodeChallenge(c))
    return shareText({ title: `Level Up challenge: ${c.title}`, text: `I challenge you: ${c.title}. Reach ${c.target} in ${c.days} days. Join in Level Up:`, url }).then(notify)
  }
  const shareResult = () => {
    const url = challengeUrl(codeTransport.encodeResult(c, name, p.completions, p.xp))
    return shareText({ title: `My result: ${c.title}`, text: `${name}: ${p.completions}/${c.target} on "${c.title}" (self-reported).`, url }).then(notify)
  }
  const addFriend = () => {
    const r = codeTransport.decodeResult(extractCode(code))
    if (!r) return setErr('That is not a result code. Ask your friend to share their result again.')
    if (r.id !== c.id) return setErr('This result belongs to a different challenge.')
    addResult(c.id, { name: r.name, completions: r.completions, target: r.target, xp: r.xp })
    toast({ kind: 'info', title: `${r.name}'s result added`, subtitle: 'Self-reported' }, 2800)
    setCode(''); setErr(''); setPaste(false)
  }
  const accent = p.status === 'won' ? 'var(--color-gold)' : p.status === 'ended' ? 'var(--color-ink3)' : 'var(--color-violet-soft)'

  return (
    <article className="card relative overflow-hidden p-4" aria-label={`Challenge ${c.title}`}>
      <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: accent }} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="micro" style={{ color: accent }}>{p.status === 'won' ? 'Target reached' : p.status === 'ended' ? 'Ended' : `${p.daysLeft} day${p.daysLeft === 1 ? '' : 's'} left`}{c.role === 'guest' ? ` · from ${c.creator}` : ''}</p>
          <h3 className="mt-1 text-[1.0625rem] font-semibold leading-tight">{c.title}</h3>
          <p className="text-[0.8125rem] text-ink3">{c.skillName} · {c.days} days</p>
        </div>
        <div className="num text-right"><span className="text-[1.5rem] font-bold">{p.completions}</span><span className="text-ink3">/{c.target}</span></div>
      </div>
      <div className="mt-3"><AscentBar value={p.pct} size="md" label={`${p.completions} of ${c.target}`} /></div>

      <ul className="mt-4 space-y-1.5" aria-label="Standings (self-reported)">
        {rows.map((r, i) => (
          <li key={r.id} className={`flex items-center gap-2 rounded-[10px] px-3 py-2 text-[0.875rem] ${r.me ? 'bg-violet/10' : 'bg-s2'}`}>
            <span className="num w-5 text-ink3">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{r.me ? `${r.name} (you)` : r.name}</span>
            <span className="num">{r.completions}/{c.target}</span>
            {r.selfReported && <span className="micro rounded-full bg-s3 px-2 py-0.5 !text-ink2">self-reported</span>}
          </li>
        ))}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Button className="whitespace-nowrap !px-3" onClick={invite}><Share2 size={17} /> Invite</Button>
        <Button variant="secondary" className="whitespace-nowrap !px-3" onClick={shareResult}><Link2 size={17} /> Share result</Button>
        <Button variant="secondary" className="whitespace-nowrap !px-3" onClick={() => setPaste(true)}><Users size={17} /> Add friend result</Button>
        <Button variant="ghost" onClick={() => setConfirm(true)} aria-label="Delete challenge"><Trash2 size={17} /> Delete</Button>
      </div>

      <Sheet open={paste} onClose={() => setPaste(false)} title="Add a friend’s result" footer={<Button size="lg" full onClick={addFriend} disabled={!code.trim()}>Add result</Button>}>
        <div className="space-y-3">
          <SelfReportedNote compact />
          <Field label="Result link or code" error={err}>{(id) => <textarea id={id} rows={3} className={`${inputCls} h-auto py-3`} value={code} placeholder="Paste the link your friend sent" onChange={(e) => { setCode(e.target.value); setErr('') }} />}</Field>
        </div>
      </Sheet>
      <ConfirmDialog open={confirm} title="Delete this challenge?" body="Your quests and XP are not affected. Friends keep their own copies." confirmLabel="Delete"
        onCancel={() => setConfirm(false)} onConfirm={() => { del(c.id); setConfirm(false) }} />
    </article>
  )
}

function CreateChallenge({ open, onClose }: { open: boolean; onClose: () => void }) {
  const add = useGameStore((s) => s.addChallenge)
  const skills = Object.values(useGameStore((s) => s.skills)).filter((s) => !s.archived)
  const toast = useUiStore((s) => s.pushToast)
  const [title, setTitle] = useState('')
  const [skillId, setSkillId] = useState('')
  const [target, setTarget] = useState(10)
  const [days, setDays] = useState(7)
  const [err, setErr] = useState('')
  const save = () => {
    if (!title.trim()) return setErr('Name your challenge')
    const sk = skills.find((s) => s.id === skillId)
    add({ title, skillName: sk?.name ?? 'Any skill', skillId: sk?.id, target: Math.max(1, Math.min(999, target || 1)), days: Math.max(1, Math.min(365, days || 1)) })
    toast({ kind: 'info', title: 'Challenge created', subtitle: 'Tap Invite to send it to a friend' }, 3200)
    setTitle(''); setErr(''); onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="New challenge" footer={<Button size="lg" full onClick={save}>Create challenge</Button>}>
      <div className="space-y-4">
        <Field label="Title" error={err}>{(id) => <input id={id} className={inputCls} value={title} maxLength={60} placeholder="e.g. 10 revision sessions in a week" onChange={(e) => { setTitle(e.target.value); setErr('') }} />}</Field>
        <Field label="Skill">{() => (
          <div className="hscroll -mx-1 flex gap-2 px-1 pb-1">
            <Chip active={!skillId} onClick={() => setSkillId('')}>Any skill</Chip>
            {skills.map((s) => <Chip key={s.id} active={skillId === s.id} color={s.color} onClick={() => setSkillId(s.id)}>{s.name}</Chip>)}
          </div>
        )}</Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Target (quests)">{(id) => <input id={id} type="number" inputMode="numeric" min={1} max={999} className={inputCls} value={target} onChange={(e) => setTarget(Number(e.target.value))} />}</Field>
          <Field label="Duration (days)">{(id) => <input id={id} type="number" inputMode="numeric" min={1} max={365} className={inputCls} value={days} onChange={(e) => setDays(Number(e.target.value))} />}</Field>
        </div>
        <SelfReportedNote compact />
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

export { copyText }
