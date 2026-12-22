import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { LiveNova } from '../../components/fx/Nova'
import { topics, type Topic } from '../../domain/talk'
import { NOVA_LINES } from '../../domain/cosmetics'
import { useGameStore } from '../../store/useGameStore'
import { useToday } from '../../hooks/useToday'
import { haptic } from '../../hooks/useFeedback'

/** A real back-and-forth with Nova. The lines are hand-written and picked on the device. */
export function TalkSheet({ topic, onClose }: { topic?: string; onClose: () => void }) {
  const s = useGameStore()
  const today = useToday()
  const nav = useNavigate()
  const all = useMemo(() => topics(s, today), [s, today])
  const [cur, setCur] = useState<Topic | null>(() => all.find((t) => t.key === topic) ?? null)
  const [shown, setShown] = useState(1)
  const [heard, setHeard] = useState<string[]>([])
  const end = useRef<HTMLDivElement>(null)
  const beat = cur?.beats[Math.min(shown, cur.beats.length) - 1]
  const finished = !cur || shown >= cur.beats.length
  useEffect(() => {
    if (!cur || shown >= cur.beats.length) return
    const t = setTimeout(() => setShown((n) => n + 1), 1500)
    return () => clearTimeout(t)
  }, [cur, shown])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [cur, shown])
  const ask = (t: Topic) => { haptic(8); setCur(t); setShown(1); setHeard((h) => [...h, t.key]) }
  const act = () => {
    const a = cur?.action
    if (!a) return
    if (a.do === 'rest') { s.toggleRest(today); setCur({ key: 'rested', ask: 'Rest today', beats: [{ text: NOVA_LINES.rest[2], mood: 'sleepy' }] }); setShown(1); return }
    onClose(); setTimeout(() => nav(a.to!), 60)
  }
  const rest = all.filter((t) => t.key !== cur?.key && !heard.includes(t.key))
  return (
    <Sheet open onClose={onClose} title="Nova">
      <div className="pb-3">
        <div className="flex justify-center"><LiveNova size={128} mood={beat?.mood ?? 'happy'} /></div>
        <div aria-live="polite" className="mt-3 space-y-2">
          {cur ? (
            <>
              <p className="ml-auto w-fit max-w-[82%] rounded-[16px] rounded-br-[4px] bg-violet px-3.5 py-2 text-[0.9375rem] font-medium text-white">{cur.ask}</p>
              {cur.beats.slice(0, shown).map((b) => <p key={b.text} className="screen-in w-fit max-w-[88%] rounded-[16px] rounded-bl-[4px] bg-s3 px-3.5 py-2 text-[0.9375rem] leading-snug">{b.text}</p>)}
              {!finished && <p className="h-6 pl-2 text-ink3" aria-hidden="true">···</p>}
            </>
          ) : <p className="w-fit max-w-[88%] rounded-[16px] rounded-bl-[4px] bg-s3 px-3.5 py-2 text-[0.9375rem]">Bridge is quiet. What is on your mind?</p>}
        </div>
        {finished && cur?.action && <Button full className="mt-4" onClick={act}>{cur.action.label}</Button>}
        <div ref={end} className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Say something">
          {(rest.length ? rest : all.filter((t) => t.key !== cur?.key)).slice(0, 5).map((t) => <button key={t.key} type="button" onClick={() => ask(t)} className="press min-h-11 rounded-full border border-line-strong px-4 text-left text-[0.875rem] font-medium">{t.ask}</button>)}
        </div>
      </div>
    </Sheet>
  )
}
