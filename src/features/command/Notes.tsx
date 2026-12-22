import { X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui/primitives'
import { Icon } from '../../components/ui/Icon'
import { Coin } from '../../components/ui/PlayerParts'
import { MyShip } from '../../components/ship/Ship'
import { Place } from '../../components/space/Place'
import { useGameStore } from '../../store/useGameStore'

/** The whole game in three pictures. Shown to new players until they wave it away. */
export function HowToPlay({ onDone }: { onDone?: () => void }) {
  const steps = [
    { art: <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald text-bg"><Icon name="Check" size={26} strokeWidth={3} /></span>, t: 'Do a mission for real' },
    { art: <span className="flex h-12 items-center"><Coin size={34} /></span>, t: 'Earn XP and coins' },
    { art: <span className="flex h-12 items-center"><MyShip size={40} /></span>, t: 'Upgrade your ship' },
    { art: <Place k="woods" size={48} />, t: 'Reach new worlds' },
  ]
  return (
    <section aria-label="How to play" className="mt-3">
      <div className="flex min-h-11 items-center justify-between"><h2 className="text-[1.0625rem] font-bold">How it works</h2>{onDone && <button type="button" onClick={onDone} className="press -mr-2 h-11 px-2 text-[0.8125rem] font-semibold text-violet-soft">Got it</button>}</div>
      <ol className="grid grid-cols-4 gap-1">
        {steps.map((s, i) => (
          <li key={s.t} className="relative flex flex-col items-center gap-2 text-center text-[0.75rem] font-semibold leading-tight">
            {s.art}{s.t}
            {i < 3 && <span aria-hidden="true" className="absolute -right-1.5 top-5 text-ink3"><Icon name="ChevronRight" size={16} /></span>}
          </li>
        ))}
      </ol>
    </section>
  )
}

/** Shown once to players who arrive from Odyssey. */
export function WelcomeAboard() {
  const dismiss = useGameStore((s) => s.dismissNote)
  const worlds = useGameStore((s) => s.discovered.length)
  const nav = useNavigate()
  const bye = () => dismiss('welcome-v4')
  return (
    <section aria-label="What's new" className="facet mt-5" style={{ ['--facet-line' as string]: 'var(--color-gold)' }}>
      <div className="flex items-start gap-2 py-4 pl-4 pr-2">
        <MyShip size={56} />
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="font-bold">You have a ship now</h2>
          <p className="mt-1 text-[0.8125rem] leading-snug text-ink2">Your progress built it. {worlds > 1 ? `The ${worlds} places you had opened are already on the galaxy map. ` : ''}Skills and statistics moved to Profile, Nova and the shop to the Hangar.</p>
          <Button className="mt-3" onClick={() => { bye(); nav('/hangar') }}>See your ship</Button>
        </div>
        <button type="button" aria-label="Dismiss" onClick={bye} className="press flex h-11 w-11 shrink-0 items-center justify-center text-ink3"><X size={18} /></button>
      </div>
    </section>
  )
}
