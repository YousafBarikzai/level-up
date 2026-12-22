import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MyNova } from '../../components/fx/Nova'
import { Screen } from '../../components/ui/Screen'
import { Button, Chip, EmptyState } from '../../components/ui/primitives'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { codeTransport, extractCode } from '../../domain/challenges'
import { SelfReportedNote } from './ChallengesScreen'

/** Landing for shared links: /c/<challenge code> and /r/<result code>. Nothing is saved until the user confirms. */
export function ChallengeLink({ kind }: { kind: 'c' | 'r' }) {
  const { code = '' } = useParams()
  const nav = useNavigate()
  const clean = extractCode(code)
  const skills = Object.values(useGameStore((s) => s.skills)).filter((s) => !s.archived)
  const existing = useGameStore((s) => s.challenges)
  const accept = useGameStore((s) => s.acceptChallenge)
  const addResult = useGameStore((s) => s.addChallengeResult)
  const toast = useUiStore((s) => s.pushToast)
  const [skillId, setSkillId] = useState('')

  const shared = useMemo(() => (kind === 'c' ? codeTransport.decodeChallenge(clean) : codeTransport.decodeResult(clean)), [kind, clean])
  if (!shared) {
    return (
      <Screen title="Challenge" back>
        <EmptyState icon="Trophy" title="This link is not valid" body="The code is damaged or incomplete. Ask your friend to send it again."
          action={<Button onClick={() => nav('/challenges', { replace: true })}>Open challenges</Button>} />
      </Screen>
    )
  }
  const mine = existing[shared.id]
  const result = kind === 'r' ? (shared as ReturnType<typeof codeTransport.decodeResult>)! : null

  const joinNow = () => {
    const sk = skills.find((s) => s.id === skillId)
    const id = accept(shared, sk?.id)
    toast({ kind: 'info', title: id ? 'Challenge accepted' : 'You already have this challenge' }, 3000)
    nav('/challenges', { replace: true })
  }
  const addNow = () => {
    if (!result) return
    if (!mine) accept(shared, undefined)
    addResult(shared.id, { name: result.name, completions: result.completions, target: result.target, xp: result.xp })
    toast({ kind: 'info', title: `${result.name}'s result added`, subtitle: 'Self-reported' }, 3000)
    nav('/challenges', { replace: true })
  }

  return (
    <Screen title={kind === 'c' ? 'Challenge invite' : 'Friend result'} back>
      <div className="flex flex-col items-center pt-2 text-center">
        <MyNova size={132} mood={kind === 'c' ? 'happy' : 'surprised'} />
        <p className="mt-3 font-semibold text-gold">{kind === 'c' ? `${shared.creator} ${shared.mode === 'team' ? 'wants you on the team' : 'challenges you'}` : `${result!.name} reports`}</p>
        <h2 className="mt-1 text-[1.5rem] font-bold leading-tight">{shared.title}</h2>
        <p className="mt-1.5 text-ink2">Reach <b className="num text-ink">{shared.target}</b> {shared.skillName === 'Any skill' ? 'missions' : `${shared.skillName} missions`}{shared.mode === 'team' ? ' together' : ''} in <b className="num text-ink">{shared.days}</b> days</p>
        {result && <p className="num mt-3 text-[2rem] font-bold">{result.completions}<span className="text-ink3">{shared.mode === 'team' ? ' towards ' : '/'}{shared.target}</span></p>}
      </div>
      <div className="mt-6"><SelfReportedNote compact /></div>

      {kind === 'c' && !mine && skills.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-[0.8125rem] font-medium text-ink2">Count which of your skills?</p>
          <div className="hscroll -mx-1 flex gap-2 px-1 pb-1">
            <Chip active={!skillId} onClick={() => setSkillId('')}>Any skill</Chip>
            {skills.map((s) => <Chip key={s.id} active={skillId === s.id} color={s.color} onClick={() => setSkillId(s.id)}>{s.name}</Chip>)}
          </div>
        </div>
      )}
      <div className="mt-6 space-y-3">
        {kind === 'c'
          ? <Button size="lg" full onClick={joinNow} disabled={!!mine}>{mine ? 'Already in your challenges' : 'Accept challenge'}</Button>
          : <Button size="lg" full onClick={addNow}>{mine ? 'Add to my challenge' : 'Add result and start this challenge'}</Button>}
        <Button variant="secondary" full onClick={() => nav('/challenges', { replace: true })}>{mine ? 'Open challenges' : 'Not now'}</Button>
      </div>
    </Screen>
  )
}
