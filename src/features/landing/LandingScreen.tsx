import { useState } from 'react'
import { motion } from 'motion/react'
import { Smartphone, Swords, Trophy, Hexagon, Presentation, ArrowRight } from 'lucide-react'
import { Nova } from '../../components/fx/Nova'
import { Button } from '../../components/ui/primitives'
import { Sheet } from '../../components/ui/Sheet'
import { BossArt } from '../../components/ui/BossArt'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useGameStore } from '../../store/useGameStore'

const PREVIEWS = [
  { icon: <Swords size={20} />, title: 'Quests pay XP', body: 'Daily habits, weekly goals and one-off tasks. Finish them in real life, claim them here.' },
  { icon: <Hexagon size={20} />, title: 'Skills level up', body: 'Quran, football, revision, cooking. Each one is its own journey with badges.' },
  { icon: <Trophy size={20} />, title: 'Challenge friends', body: 'Share a link. Compare results. No account needed.' },
]

/** Public intro for new visitors. Returning players never see it. */
export function LandingScreen({ onStart }: { onStart: () => void }) {
  const reduced = useReducedMotion()
  const install = useInstallPrompt()
  const enterShowcase = useGameStore((s) => s.enterShowcase)
  const [howTo, setHowTo] = useState(false)
  const rise = (i: number) => (reduced ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.1 + i * 0.09, duration: 0.5 } })
  return (
    <div className="fixed inset-0 overflow-y-auto" style={{ background: 'radial-gradient(120% 60% at 50% 0%, rgba(111,79,245,0.28), transparent 62%), var(--color-bg)' }}>
      <div className="mx-auto flex min-h-full max-w-[560px] flex-col px-5" style={{ paddingTop: 'calc(var(--sat) + 1.5rem)', paddingBottom: 'calc(var(--sab) + 2rem)' }}>
        <motion.p {...rise(0)} className="micro text-center !text-ink2" style={{ letterSpacing: '0.3em' }}>LEVEL UP</motion.p>
        <motion.div {...rise(1)} className="mt-6 flex justify-center">
          <div className="relative">
            <span className="absolute inset-0 -z-10 rounded-full blur-3xl" style={{ background: 'radial-gradient(circle, rgba(25,217,162,0.25), transparent 70%)' }} aria-hidden="true" />
            <Nova size={168} stage={3} mood="happy" />
          </div>
        </motion.div>
        <motion.h1 {...rise(2)} className="mt-4 text-center text-[2rem] font-extrabold leading-[1.1]">
          Your life is <span className="bg-gradient-to-r from-violet-soft to-emerald bg-clip-text text-transparent">the game.</span>
        </motion.h1>
        <motion.p {...rise(3)} className="mx-auto mt-3 max-w-[32ch] text-center text-[1.0625rem] text-ink2">
          Turn revision, training and habits into XP, levels and boss fights. Meet Nova, your companion.
        </motion.p>
        <motion.div {...rise(4)} className="mt-7 space-y-3">
          <Button size="lg" full onClick={onStart}>Start Your Journey <ArrowRight size={18} /></Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => enterShowcase()}><Presentation size={17} /> Try the demo</Button>
            <Button variant="secondary" onClick={() => (install.canPrompt ? install.prompt() : setHowTo(true))}><Smartphone size={17} /> Install app</Button>
          </div>
        </motion.div>

        <motion.ul {...rise(5)} className="mt-9 space-y-3" aria-label="Features">
          {PREVIEWS.map((p) => (
            <li key={p.title} className="card flex items-start gap-3.5 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-s2 text-violet-soft">{p.icon}</span>
              <div><p className="font-semibold leading-tight">{p.title}</p><p className="mt-1 text-[0.875rem] text-ink2">{p.body}</p></div>
            </li>
          ))}
          <li className="card relative overflow-hidden p-4" style={{ background: 'radial-gradient(90% 140% at 10% 20%, rgba(109,124,255,0.2), transparent 60%), var(--color-s1)' }}>
            <div className="flex items-center gap-3.5">
              <BossArt art="titan" color="#6D7CFF" size={72} />
              <div><p className="font-semibold leading-tight">Defeat bosses with real effort</p><p className="mt-1 text-[0.875rem] text-ink2">Five study sessions take down the Revision Titan.</p></div>
            </div>
          </li>
        </motion.ul>
        <p className="mt-8 text-center text-[0.75rem] text-ink3">Free. Works offline. Your data stays on your phone.</p>
      </div>
      <Sheet open={howTo} onClose={() => setHowTo(false)} title="Install Level Up" footer={<Button size="lg" full onClick={() => setHowTo(false)}>Got it</Button>}>
        <ol className="list-decimal space-y-2 pb-2 pl-5 text-ink2">
          <li>Open this page in <b className="text-ink">Chrome</b> or <b className="text-ink">Samsung Internet</b>.</li>
          <li>Tap the menu (⋮ in Chrome, ☰ in Samsung Internet).</li>
          <li>Choose <b className="text-ink">Add to Home screen</b> or <b className="text-ink">Install app</b>.</li>
          <li>Open it from your home screen. It runs full-screen and works offline.</li>
        </ol>
      </Sheet>
    </div>
  )
}
