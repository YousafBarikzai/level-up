import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { motion, useAnimationControls } from 'motion/react'
import { novaSvgInner, type NovaLook } from './novaArt'
import { useGameStore } from '../../store/useGameStore'
import { useUiStore, type NovaMood } from '../../store/useUiStore'
import { NOVA_LINES, novaStage } from '../../domain/cosmetics'
import { equipped } from '../../domain/items'
import { totalXp } from '../../domain/progress'
import { levelFromXp } from '../../domain/levels'
import { currentStreak } from '../../domain/streaks'
import { toLocalDate } from '../../domain/dates'
import { haptic } from '../../hooks/useFeedback'
import { useReducedMotion } from '../../hooks/useReducedMotion'

export function Nova({ size = 80, mood = 'idle', stage = 1, className = '', label, skin, custom, form, head, face, neck, back, fx, idle }: {
  size?: number; mood?: NovaMood; stage?: number; className?: string; label?: string
} & NovaLook) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const html = useMemo(
    () => novaSvgInner({ mood, stage, uid, skin, custom, form, head, face, neck, back, fx, idle }),
    [mood, stage, uid, skin, custom, form, head, face, neck, back, fx, idle],
  )
  return (
    <svg
      viewBox="0 0 120 120" width={size} height={size} role="img" className={className}
      aria-label={label ?? `Nova, your companion, stage ${stage}`} style={{ overflow: 'visible' }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/** What Nova is wearing right now, already checked against what the player owns. */
export function useNovaLook(): Required<Omit<NovaLook, 'custom'>> & Pick<NovaLook, 'custom'> & { stage: number } {
  const unlocked = useGameStore((s) => s.unlocked)
  const plusDemo = useGameStore((s) => s.plusDemo)
  const cosmetics = useGameStore((s) => s.cosmetics)
  const level = useGameStore((s) => levelFromXp(totalXp(s)).level)
  return useMemo(() => {
    const g = (slot: Parameters<typeof equipped>[1]) => equipped({ unlocked, plusDemo, cosmetics }, slot)
    return {
      skin: g('nova'), custom: cosmetics.custom, form: g('form'), head: g('head'), face: g('face'), neck: g('neck'), back: g('back'), fx: g('fx'), idle: g('idle'),
      stage: novaStage(level).stage,
    }
  }, [unlocked, plusDemo, cosmetics, level])
}

/** Nova as the player dressed them. */
export function MyNova({ size, mood, className, over }: { size?: number; mood?: NovaMood; className?: string; over?: Partial<NovaLook> & { stage?: number } }) {
  const look = useNovaLook()
  return <Nova size={size} mood={mood} className={className} {...look} {...over} />
}

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)]
const POKES: NovaMood[] = ['happy', 'wink', 'surprised', 'love', 'proud']

/**
 * A living Nova: eyes follow your finger, a tap gets a reaction, many taps make them dizzy,
 * and you can drag them around; they spring back home.
 */
export function LiveNova({ size = 150, mood, over, onPoke, say = true }: { size?: number; mood?: NovaMood; over?: Partial<NovaLook> & { stage?: number }; onPoke?: () => void; say?: boolean }) {
  const nova = useUiStore((s) => s.nova)
  const react = useUiStore((s) => s.novaReact)
  const reduced = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const taps = useRef<number[]>([])
  const dragged = useRef(false)
  const [local, setLocal] = useState<NovaMood | null>(null)
  const ctl = useAnimationControls()

  useEffect(() => {
    if (reduced) return
    const move = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect()
      if (!r) return
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2)
      const d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 160)
      ref.current!.style.setProperty('--ex', `${((dx / d) * 4 * k).toFixed(2)}px`)
      ref.current!.style.setProperty('--ey', `${((dy / d) * 3 * k).toFixed(2)}px`)
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', move, { passive: true })
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', move) }
  }, [reduced])

  const poke = useCallback(() => {
    if (dragged.current) { dragged.current = false; return }
    const now = Date.now()
    taps.current = [...taps.current.filter((t) => now - t < 2600), now]
    const dizzy = taps.current.length >= 6
    const m = dizzy ? 'dizzy' : pick(POKES as string[]) as NovaMood
    haptic(dizzy ? [20, 40, 20, 40, 20] : 10)
    if (dizzy) taps.current = []
    if (say) react(m, dizzy ? pick(NOVA_LINES.dizzy) : taps.current.length > 2 ? pick(NOVA_LINES.poke) : pick(NOVA_LINES.idle), 3600)
    else { setLocal(m); setTimeout(() => setLocal(null), 1800) }
    if (!reduced) ctl.start({ scale: [1, 0.9, 1.08, 1], transition: { duration: 0.45 } })
    onPoke?.()
  }, [ctl, onPoke, react, reduced, say])

  return (
    <motion.div
      ref={ref} drag={!reduced} dragSnapToOrigin dragElastic={0.55} dragConstraints={{ left: -90, right: 90, top: -70, bottom: 40 }}
      dragTransition={{ bounceStiffness: 420, bounceDamping: 14 }} whileDrag={{ scale: 1.06, rotate: 6 }} animate={ctl}
      onDragStart={() => { dragged.current = true; if (say) react('surprised', 'Wheee!', 2200); else setLocal('surprised') }}
      onDragEnd={() => { setTimeout(() => { dragged.current = false }, 60); if (!say) setTimeout(() => setLocal(null), 700) }}
      className="inline-block cursor-grab touch-none active:cursor-grabbing" style={{ width: size, height: size }}
    >
      <button type="button" onClick={poke} aria-label="Say hello to Nova" className="block h-full w-full rounded-full">
        <MyNova size={size} mood={local ?? mood ?? nova.mood} over={over} />
      </button>
    </motion.div>
  )
}

/** Greets once, then says something encouraging now and then while the screen is open. */
export function useNovaChatter() {
  const react = useUiStore((s) => s.novaReact)
  const speak = useUiStore((s) => s.novaSpeak)
  useEffect(() => {
    const first = setTimeout(() => {
      if (useUiStore.getState().nova.line) return
      const st = useGameStore.getState()
      const streak = currentStreak(st.completions, toLocalDate(), st.restDays)
      const hasQuests = Object.keys(st.quests).length > 0
      react('happy', !st.completions.length && hasQuests ? pick(NOVA_LINES.first) : !hasQuests ? pick(NOVA_LINES.none) : streak >= 3 ? pick(NOVA_LINES.streak) : pick(NOVA_LINES.welcome), 4800)
    }, 900)
    const iv = setInterval(() => { if (document.visibilityState === 'visible' && !useUiStore.getState().nova.line) speak() }, 45_000)
    return () => { clearTimeout(first); clearInterval(iv) }
  }, [react, speak])
}
