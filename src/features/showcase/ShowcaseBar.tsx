import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Presentation, RotateCcw, X } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { Button } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore } from '../../store/useUiStore'
import { useQuestToggle } from '../../hooks/useComplete'
import { useQuestViews } from '../../hooks/useQuestViews'
import { levelFromXp } from '../../domain/levels'
import { totalXp } from '../../domain/progress'
import { novaStage } from '../../domain/cosmetics'
import { Tour } from './Tour'

/** Persistent banner while Showcase Mode is on: sample data is always labelled and one tap from exit. */
export function ShowcaseBar() {
  const on = useGameStore((s) => s.mode === 'showcase')
  const exit = useGameStore((s) => s.exitShowcase)
  const toast = useUiStore((s) => s.pushToast)
  const setTour = useUiStore((s) => s.setTour)
  const [open, setOpen] = useState(false)
  useEffect(() => { setTour(on ? 0 : null) }, [on, setTour])
  if (!on) return null
  return (
    <>
      <div className="relative z-30 flex shrink-0 items-center gap-2 border-b border-gold/30 bg-[#241d0c] px-3 text-[0.8125rem]" style={{ paddingTop: 'var(--sat)' }} role="status">
        <Presentation size={16} className="shrink-0 text-gold" aria-hidden="true" />
        <p className="min-w-0 flex-1 py-1.5 leading-tight"><span className="block font-semibold text-gold">Showcase Mode</span><span className="block text-[0.6875rem] text-ink2">Sample data, not your progress</span></p>
        <button type="button" onClick={() => setOpen(true)} aria-label="Demo tools" className="press h-11 rounded-full px-3 font-semibold text-ink">Tools</button>
        <button type="button" onClick={() => { exit(); location.hash = '#/'; toast({ kind: 'info', title: 'Back to your profile', subtitle: 'Your real progress was never changed' }, 3200) }}
          className="press flex h-11 items-center gap-1 rounded-full px-3 font-semibold text-ink2"><X size={15} /> Exit</button>
      </div>
      <Tour />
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
  const setTour = useUiStore((s) => s.setTour)
  const mid = () => ({ x: window.innerWidth / 2, y: window.innerHeight * 0.45 })
  const run = (fn: () => void) => { setTour(null); onClose(); setTimeout(fn, 320) }
  const go = (p: string) => () => run(() => nav(p))
  const done = (title: string) => useUiStore.getState().pushToast({ kind: 'info', title, subtitle: 'Use Reset demo to play it again' })

  const complete = () => run(() => {
    const v = views.find((x) => x.status === 'available' && x.quest.id !== 'qRev')
    if (v) toggle(v.quest.id, false, mid()); else done('All sample missions done')
  })
  const boss = () => run(() => {
    const v = views.find((x) => x.quest.id === 'qRev' && x.status === 'available')
    if (v) toggle(v.quest.id, false, mid()); else done('Boss already defeated')
  })
  const levelUp = () => run(() => {
    const info = levelFromXp(totalXp(state))
    toggle(state.addQuest({ title: 'A big breakthrough', skillIds: [], difficulty: 'epic', customXp: Math.max(1, info.xpRemaining), recurrence: 'once', tier: 'side' }), false, mid())
  })
  const stage = novaStage(levelFromXp(totalXp(state)).level).stage
  const list: [string, string, string, () => void][] = [
    ['Route', 'Replay the guided voyage', 'Six legs, about 80 seconds', () => { state.resetAll(); onClose(); setTimeout(() => { setTour(null); setTimeout(() => setTour(0), 30) }, 320) }],
    ['Rocket', 'Launch the ship', 'Out of the hangar', () => run(() => queue([{ type: 'launch' }]))],
    ['Orbit', 'Discover a mysterious galaxy', 'Hyperspace, then a rift', () => run(() => queue([{ type: 'voyage', from: 'ridge', to: 'cradle', first: true }]))],
    ['Shield', 'Upgrade the shield', 'In the refit bay', () => run(() => queue([{ type: 'refit', system: 'shield', mark: 4 }]))],
    ['Crown', 'Evolve the ship', 'Cruiser becomes Odyssey class', () => run(() => queue([{ type: 'ship', from: 4, to: 5 }]))],
    ['Zap', 'Complete a mission', 'XP orbs fly to the bar', complete],
    ['Star', 'Level up', 'The full cinematic', levelUp],
    ['Sparkles', 'Evolve Nova', 'Prime becomes Supernova', () => run(() => queue([{ type: 'evolve', from: Math.min(4, stage), to: Math.min(4, stage) + 1 }]))],
    ['Trophy', 'Unlock an achievement', 'Gold banner', () => run(() => queue([{ type: 'unlock', title: 'Week Warrior', subtitle: 'Achievement · 7-day streak', icon: 'Trophy' }]))],
    ['Sword', 'Defeat the Revision Titan', 'Killing blow and victory', boss],
    ['Backpack', 'Open the inventory', 'Trophies and earned items', go('/inventory')],
    ['ListChecks', 'See the campaigns', 'Goals as connected steps', go('/campaigns')],
    ['Users', 'Share a challenge', 'Peer-to-peer link or code', go('/challenges')],
    ['Crown', 'Preview Plus', 'A labelled product preview', () => { state.setPlusDemo(true); go('/plus')() }],
  ]
  return (
    <Sheet open={open} onClose={onClose} title="Demo tools" footer={<Button variant="secondary" full onClick={() => { state.resetAll(); onClose() }}><RotateCcw size={17} /> Reset demo</Button>}>
      <p className="mb-1 text-[0.8125rem] text-ink2">All of this happens on sample data in memory. Your real profile is parked safely.</p>
      <ul className="rows">
        {list.map(([icon, label, sub, on]) => (
          <li key={label}><button type="button" onClick={on} className="press flex min-h-14 w-full items-center gap-4 py-2 text-left">
            <Icon name={icon} size={21} className="text-gold" /><span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{label}</span><span className="block text-[0.75rem] text-ink3">{sub}</span></span><ChevronRight size={17} className="text-ink3" />
          </button></li>
        ))}
      </ul>
    </Sheet>
  )
}
