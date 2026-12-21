import { useEffect, useId, useMemo } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { novaSvgInner } from './novaArt'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore, type NovaMood } from '../../store/useUiStore'
import { NOVA_LINES, novaStage } from '../../domain/cosmetics'
import { totalXp } from '../../domain/progress'
import { levelFromXp } from '../../domain/levels'
import { currentStreak } from '../../domain/streaks'
import { toLocalDate } from '../../domain/dates'

export function Nova({ size = 80, mood = 'idle', stage = 1, skin = 'aurora', className = '' }: {
  size?: number; mood?: NovaMood; stage?: number; skin?: string; className?: string
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const html = useMemo(() => novaSvgInner({ mood, stage, skin, uid }), [mood, stage, skin, uid])
  return (
    <svg
      viewBox="0 0 120 120" width={size} height={size} role="img" className={className}
      aria-label={`Nova, your companion, stage ${stage}`} style={{ overflow: 'visible' }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]

/** Compact dashboard companion: reacts to quests, evolves with level, speaks now and then. */
export function NovaCompanion() {
  const state = useGameStore()
  const nova = useUiStore((s) => s.nova)
  const react = useUiStore((s) => s.novaReact)
  const speak = useUiStore((s) => s.novaSpeak)
  const level = levelFromXp(totalXp(state)).level
  const stage = novaStage(level)

  // greet once, then say something encouraging every so often while the dashboard is open
  useEffect(() => {
    const first = setTimeout(() => {
      const st = useGameStore.getState()
      const streak = currentStreak(st.completions, toLocalDate())
      const hasQuests = Object.keys(st.quests).length > 0
      react('happy', !hasQuests ? pick(NOVA_LINES.none) : streak >= 3 ? pick(NOVA_LINES.streak) : pick(NOVA_LINES.welcome), 4800)
    }, 900)
    const iv = setInterval(() => { if (document.visibilityState === 'visible' && !useUiStore.getState().nova.line) speak() }, 45_000)
    return () => { clearTimeout(first); clearInterval(iv) }
  }, [react, speak])

  const mood: NovaMood = nova.mood
  return (
    <section className="flex items-center gap-2" aria-label="Nova, your companion">
      <button type="button" onClick={speak} aria-label="Talk to Nova" className="press -ml-1 flex h-[84px] w-[84px] shrink-0 items-center justify-center">
        <Nova size={78} mood={mood} stage={stage.stage} skin={state.cosmetics.nova} />
      </button>
      <div className="min-h-[56px] flex-1" aria-live="polite">
        <AnimatePresence mode="wait">
          {nova.line ? (
            <motion.div
              key={nova.key}
              initial={{ opacity: 0, x: -8, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative inline-block max-w-full rounded-[14px] rounded-bl-[4px] border border-line-strong bg-s2 px-3.5 py-2.5 text-[0.875rem] font-medium leading-snug"
            >
              {nova.line}
            </motion.div>
          ) : (
            <motion.p key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="micro">
              Nova · {stage.name} <span className="text-ink3/90">· evolves at Lv {nextStageLevel(level)}</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}

function nextStageLevel(level: number): string {
  const next = [5, 10, 20, 35].find((l) => l > level)
  return next ? String(next) : 'MAX'
}
