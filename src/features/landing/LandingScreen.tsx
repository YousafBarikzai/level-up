import { useState } from 'react'
import { motion } from 'motion/react'
import { ArrowRight, Presentation, Smartphone } from 'lucide-react'
import { Scene } from '../../components/art/Scene'
import { sceneGround } from '../../components/art/scenes'
import { Nova } from '../../components/fx/Nova'
import { Button } from '../../components/ui/primitives'
import { Sheet } from '../../components/ui/Sheet'
import { BossArt } from '../../components/ui/BossArt'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useGameStore } from '../../store/useGameStore'

/** Public intro for new visitors. Returning players never see it. */
export function LandingScreen({ onStart }: { onStart: () => void }) {
  const reduced = useReducedMotion()
  const install = useInstallPrompt()
  const enterShowcase = useGameStore((s) => s.enterShowcase)
  const [howTo, setHowTo] = useState(false)
  const rise = (i: number) => (reduced ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.15 + i * 0.12, duration: 0.5 } })
  return (
    <div className="fixed inset-0 overflow-y-auto bg-bg">
      <main className="mx-auto max-w-[560px]" style={{ paddingBottom: 'calc(var(--sab) + 2.5rem)' }}>
        <section className="relative flex min-h-[min(100dvh,860px)] flex-col justify-end overflow-hidden" style={{ background: sceneGround('camp') }}>
          <div className="absolute inset-x-0 top-0 h-[68%]"><Scene name="camp" /></div>
          <div className="absolute inset-x-0 top-[38%] h-[30%]" style={{ background: `linear-gradient(180deg, transparent, ${sceneGround('camp')})` }} />
          <p className="num absolute inset-x-0 text-center text-[1.125rem] font-bold" style={{ top: 'calc(var(--sat) + 18px)' }}>Level Up</p>
          <motion.div {...rise(0)} className="relative flex justify-center"><Nova size={196} stage={3} mood="happy" neck="scarf" fx="fireflies" /></motion.div>
          <div className="relative px-5 pb-7 pt-3">
            <motion.h1 {...rise(1)} className="text-center text-[2.375rem] font-extrabold leading-[1.05]">Your life is the game.</motion.h1>
            <motion.p {...rise(2)} className="mx-auto mt-3 max-w-[31ch] text-center text-[1.0625rem] text-ink2">Finish real quests. Grow real skills. Nova grows with you.</motion.p>
            <motion.div {...rise(3)} className="mt-6 space-y-3">
              <Button size="lg" full onClick={onStart}>Start Your Journey <ArrowRight size={18} /></Button>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={() => enterShowcase()}><Presentation size={17} /> Try the demo</Button>
                <Button variant="secondary" onClick={() => (install.canPrompt ? install.prompt() : setHowTo(true))}><Smartphone size={17} /> Install app</Button>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="flex items-center gap-4 px-5 pt-10">
          <div className="min-w-0 flex-1"><h2 className="text-[1.375rem] font-bold leading-tight">Bosses fall to real work</h2><p className="mt-2 text-ink2">Five study sessions bring down the Revision Titan. Tapping does nothing. Turning up does.</p></div>
          <BossArt art="titan" color="#6D7CFF" size={142} phase={2} />
        </section>
        <section className="flex items-center gap-4 px-5 pt-10">
          <svg viewBox="0 0 150 150" className="h-[142px] w-[142px] shrink-0" role="img" aria-label="A skill tree with four of seven nodes unlocked">
            <path d="M75 20 L40 62 M75 20 L110 62 M40 62 L22 108 M40 62 L75 108" stroke="#19D9A2" strokeWidth="4" fill="none" /><path d="M110 62 L75 108 M110 62 L128 108 M75 108 L75 140" stroke="rgba(255,255,255,.2)" strokeWidth="3" strokeDasharray="3 6" fill="none" />
            {([[75, 20, 1], [40, 62, 1], [110, 62, 1], [22, 108, 1], [75, 108, 2], [128, 108, 0]] as const).map(([x, y, s]) => <path key={`${x}${y}`} transform={`translate(${x} ${y})`} d="M0 -17 L14.7 -8.5 V8.5 L0 17 L-14.7 8.5 V-8.5 Z" fill={s === 1 ? '#19D9A2' : '#181D33'} stroke={s === 2 ? '#F5C451' : s ? '#fff' : 'rgba(255,255,255,.25)'} strokeOpacity={s === 1 ? 0.5 : 1} strokeWidth="3" strokeLinejoin="round" />)}
          </svg>
          <div className="min-w-0 flex-1"><h2 className="text-[1.375rem] font-bold leading-tight">Every skill is a tree</h2><p className="mt-2 text-ink2">Quran, football, revision, coding. Grow the ready-made trees or plant your own.</p></div>
        </section>
        <section className="px-5 pt-10">
          <h2 className="text-[1.375rem] font-bold leading-tight">A world that opens as you do</h2>
          <div className="mt-4 grid h-[150px] grid-cols-3 gap-1.5 overflow-hidden rounded-[18px]" aria-hidden="true">{['woods', 'harbour', 'city'].map((k) => <div key={k} className="relative overflow-hidden"><Scene name={k} drift={false} /></div>)}</div>
          <p className="mt-3 text-ink2">Eight regions, from Lantern Camp to Dawn Summit. Rest days never cost you anything.</p>
        </section>
        <p className="mt-12 px-5 text-center text-[0.8125rem] text-ink3">Free. Works offline. Your data stays on your phone.</p>
      </main>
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
