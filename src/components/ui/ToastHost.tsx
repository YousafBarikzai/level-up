import { AnimatePresence, motion } from 'motion/react'
import { Trophy, Undo2, Info, AlertTriangle } from 'lucide-react'
import { TOUR_END, useUiStore } from '../../store/useUiStore'
import { useGameStore } from '../../store/useGameStore'
import { Coin } from './PlayerParts'
import { useReducedMotion } from '../../hooks/useReducedMotion'

export function ToastHost() {
  const toasts = useUiStore((s) => s.toasts)
  const dismiss = useUiStore((s) => s.dismissToast)
  const undo = useGameStore((s) => s.undoCompletion)
  const tour = useUiStore((s) => s.tour)
  const say = useUiStore((s) => s.say)
  const reduced = useReducedMotion()
  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[60] mx-auto flex max-w-[560px] flex-col items-stretch gap-2 px-4"
      style={{ bottom: `calc(var(--nav-h) + var(--sab) + ${tour === null ? 84 : tour >= TOUR_END ? 196 : 104}px)` }}
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id} layout={!reduced}
            initial={{ opacity: 0, y: reduced ? 0 : 16, scale: reduced ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="pointer-events-auto flex items-center gap-3 rounded-[16px] border border-line-strong bg-s2 p-3 pl-4 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
          >
            <span className={t.kind === 'milestone' ? 'text-gold' : t.kind === 'error' ? 'text-danger' : t.kind === 'xp' ? 'text-emerald' : 'text-violet-soft'}>
              {t.kind === 'milestone' ? <Trophy size={20} /> : t.kind === 'error' ? <AlertTriangle size={20} /> : t.kind === 'info' ? <Info size={20} /> : null}
              {t.kind === 'xp' && <span className="num text-lg font-bold">+{t.title}</span>}
            </span>
            <div className="min-w-0 flex-1">
              {t.kind !== 'xp' && <div className="truncate font-semibold">{t.title}</div>}
              {t.kind === 'xp' && <div className="truncate font-semibold">XP{t.subtitle ? ` · ${t.subtitle}` : ''}</div>}
              {t.kind === 'xp' && !!t.coins && <div className="num flex items-center gap-1 text-[0.8125rem] font-bold text-gold"><Coin size={14} />+{t.coins}</div>}
              {t.kind !== 'xp' && t.subtitle && <div className="truncate text-[0.8125rem] text-ink2">{t.subtitle}</div>}
            </div>
            {t.undoCompletionId && (
              <button
                className="press flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-violet-soft"
                onClick={() => { undo(t.undoCompletionId!); dismiss(t.id); say('Completion undone') }}
              >
                <Undo2 size={16} /> Undo
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
