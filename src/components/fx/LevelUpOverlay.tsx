import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef } from 'react'
import { useUiStore } from '../../store/useUiStore'
import { useGameStore } from '../../store/useGameStore'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { rankForLevel } from '../../domain/levels'
import { LevelCrest } from '../ui/Progress'
import { Button, SkillTile } from '../ui/primitives'
import { haptic } from '../../hooks/useFeedback'

export function LevelUpOverlay() {
  const queue = useUiStore((s) => s.levelUps)
  const shift = useUiStore((s) => s.shiftLevelUp)
  const skills = useGameStore((s) => s.skills)
  const reduced = useReducedMotion()
  const current = queue[0]
  const btn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!current) return
    haptic([20, 40, 30])
    const t = setTimeout(() => btn.current?.focus(), 80)
    return () => clearTimeout(t)
  }, [current])

  const confetti = useMemo(
    () => Array.from({ length: 36 }, (_, i) => ({
      left: Math.random() * 100, dx: (Math.random() - 0.5) * 120, rot: Math.random() * 540,
      delay: Math.random() * 0.5, dur: 1.1 + Math.random() * 0.9, w: 4 + Math.random() * 4,
      c: ['#F5C451', '#FFE08A', '#A996FF', '#19D9A2'][i % 4],
    })), [current],
  )

  const isPlayer = current?.kind === 'player'
  const skill = current?.skillId ? skills[current.skillId] : undefined
  const accent = isPlayer ? '#F5C451' : skill?.color ?? '#F5C451'
  const rankChanged = isPlayer && current && rankForLevel(current.to) !== rankForLevel(current.from)

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          key={`${current.kind}-${current.skillId}-${current.to}`}
          role="dialog" aria-modal="true" aria-label="Level up"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#05070f]/90 px-8"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
          onClick={shift}
        >
          {!reduced && (
            <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              {confetti.map((p, i) => (
                <span
                  key={i} className="absolute top-0 rounded-[1px]"
                  style={{
                    left: `${p.left}%`, width: p.w, height: p.w * 1.6, background: p.c,
                    ['--dx' as string]: `${p.dx}px`, ['--rot' as string]: `${p.rot}deg`,
                    animation: `shower ${p.dur}s ${p.delay}s ease-in forwards`, opacity: 0,
                  }}
                />
              ))}
            </div>
          )}
          <div className="relative flex w-full max-w-[320px] flex-col items-center gap-4 text-center" onClick={(e) => e.stopPropagation()}>
            {!reduced && (
              <span className="absolute top-[26px] h-24 w-24 rounded-full border-2" style={{ borderColor: accent, animation: 'ring 1s ease-out forwards' }} />
            )}
            <motion.div
              initial={reduced ? { opacity: 0 } : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={reduced ? { duration: 0.15 } : { type: 'spring', stiffness: 260, damping: 16 }}
            >
              {isPlayer ? <LevelCrest level={current.to} size={112} gold /> : (
                <div className="flex flex-col items-center gap-3">
                  {skill && <SkillTile icon={skill.icon} color={skill.color} size={64} />}
                </div>
              )}
            </motion.div>
            <div>
              <p className="micro" style={{ color: accent }}>{isPlayer ? 'Level up' : 'Skill level up'}</p>
              <h2 className="num mt-1 text-[1.75rem] font-bold leading-tight">
                {isPlayer ? `Level ${current.to}` : `${skill?.name ?? 'Skill'} · Lv ${current.to}`}
              </h2>
              {isPlayer && (
                <p className="mt-1 text-ink2">
                  {rankChanged ? <>New rank: <span className="font-semibold text-gold">{rankForLevel(current.to)}</span></> : <span className="text-gold">{rankForLevel(current.to)}</span>}
                </p>
              )}
              {!isPlayer && <p className="mt-1 text-ink2">{current.from} → {current.to}</p>}
            </div>
            <Button ref={btn} size="lg" full onClick={shift} className="mt-2">
              {queue.length > 1 ? 'Next' : 'Continue'}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
