import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Presentation, X, Zap, Sword, Trophy, Share2, Sparkles, RotateCcw, ArrowUpCircle } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useQuestToggle } from '../../hooks/useComplete'
import { useQuestViews } from '../../hooks/useQuestViews'
import { levelFromXp } from '../../domain/levels'
import { totalXp } from '../../domain/progress'

/** Persistent banner while Showcase Mode is on: sample data is always labelled and one tap from exit. */
export function ShowcaseBar() {
  const mode = useGameStore((s) => s.mode)
  const exit = useGameStore((s) => s.exitShowcase)
  const toast = useUiStore((s) => s.pushToast)
  const [open, setOpen] = useState(false)
  if (mode !== 'showcase') return null
  return (
    <>
      <div className="relative z-30 flex shrink-0 items-center gap-2 border-b border-gold/30 bg-[#241d0c] px-3 text-[0.8125rem]" style={{ paddingTop: 'var(--sat)' }} role="status">
        <Presentation size={16} className="shrink-0 text-gold" aria-hidden="true" />
        <p className="min-w-0 flex-1 py-1.5 leading-tight"><span className="block font-semibold text-gold">Showcase Mode</span><span className="block text-[0.6875rem] text-ink2">Sample data, not your progress</span></p>
        <button type="button" onClick={() => setOpen(true)} aria-label="Demo tools" className="press h-11 rounded-full px-3 font-semibold text-ink">Tools</button>
        <button type="button" onClick={() => { exit(); toast({ kind: 'info', title: 'Back to your profile', subtitle: 'Your real progress was never changed' }, 3200) }}
          className="press flex h-11 items-center gap-1 rounded-full px-3 font-semibold text-ink2"><X size={15} /> Exit</button>
      </div>
      <DemoPanel open={open} onClose={() => setOpen(false)} />
    </>
  )
}

function DemoPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const toggle = useQuestToggle()
  const views = useQuestViews()
  const state = useGameStore()
  const queue = useUiStore((s) => s.queueCelebrations)
  const mid = () => ({ x: window.innerWidth / 2, y: window.innerHeight * 0.45 })
  const run = (fn: () => void) => { onClose(); setTimeout(fn, 320) }

  const complete = () => run(() => {
    const v = views.find((x) => x.status === 'available' && x.quest.id !== 'qRev')
    if (v) toggle(v.quest.id, false, mid())
    else useUiStore.getState().pushToast({ kind: 'info', title: 'All sample quests done', subtitle: 'Use Reset demo to start again' })
  })
  const boss = () => run(() => {
    const v = views.find((x) => x.quest.id === 'qRev' && x.status === 'available')
    if (v) toggle(v.quest.id, false, mid())
    else useUiStore.getState().pushToast({ kind: 'info', title: 'Boss already defeated', subtitle: 'Use Reset demo to replay it' })
  })
  const levelUp = () => run(() => {
    const info = levelFromXp(totalXp(state))
    const id = state.addQuest({ title: 'Demo: big breakthrough', skillIds: [], difficulty: 'epic', customXp: Math.max(1, info.xpRemaining), recurrence: 'once', tier: 'side' })
    toggle(id, false, mid())
  })
  const achievement = () => run(() => queue([{ type: 'unlock', title: 'Week Warrior', subtitle: 'Achievement · 7-day streak', icon: 'Trophy' }]))
  const premium = () => { state.setPlusDemo(true); onClose(); nav('/plus') }

  const items: { icon: React.ReactNode; label: string; sub: string; on: () => void }[] = [
    { icon: <Zap size={20} />, label: 'Complete a quest', sub: 'XP orbs fly to the bar', on: complete },
    { icon: <ArrowUpCircle size={20} />, label: 'Level up', sub: 'Cinematic with Nova', on: levelUp },
    { icon: <Trophy size={20} />, label: 'Unlock an achievement', sub: 'Gold banner', on: achievement },
    { icon: <Sword size={20} />, label: 'Defeat the Revision Titan', sub: 'Killing blow and victory', on: boss },
    { icon: <Share2 size={20} />, label: 'Share a challenge', sub: 'Peer-to-peer link or code', on: () => { onClose(); nav('/challenges') } },
    { icon: <Sparkles size={20} />, label: 'Preview Plus', sub: 'Themes, elite boss, stats', on: premium },
  ]
  return (
    <Sheet open={open} onClose={onClose} title="Demo tools"
      footer={<Button variant="secondary" full onClick={() => { state.resetAll(); onClose() }}><RotateCcw size={17} /> Reset demo</Button>}>
      <p className="mb-3 text-[0.8125rem] text-ink2">Everything here happens on sample data in memory. Your real profile is parked safely and returns when you exit.</p>
      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.label}>
            <button type="button" onClick={i.on} className="card press flex min-h-14 w-full items-center gap-3 p-3 text-left">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-s2 text-violet-soft">{i.icon}</span>
              <span className="min-w-0"><span className="block font-semibold leading-tight">{i.label}</span><span className="block text-[0.75rem] text-ink3">{i.sub}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
