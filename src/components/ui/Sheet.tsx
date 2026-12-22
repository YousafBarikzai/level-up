import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useBackClose } from '../../hooks/useBackClose'
import { useReducedMotion } from '../../hooks/useReducedMotion'

export function Sheet({ open, onClose, title, children, footer, headerRight }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; headerRight?: ReactNode
}) {
  const reduced = useReducedMotion()
  const panel = useRef<HTMLDivElement>(null)
  useBackClose(open, onClose)

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const t = setTimeout(() => {
      // someone quick may already be typing in another field: leave them there
      if (panel.current?.contains(document.activeElement) && document.activeElement !== panel.current) return
      const first = panel.current?.querySelector<HTMLElement>('input, textarea, button[data-autofocus]')
      ;(first ?? panel.current)?.focus({ preventScroll: true })
    }, 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, textarea, select, [tabindex="0"]')
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); prev?.focus?.({ preventScroll: true }) }
  }, [open, onClose])

  // rendered at page level so no parent can clip it or paint over it
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div
            className="absolute inset-0 bg-black/60"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.01 : 0.2 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
            className="relative flex max-h-[92dvh] w-full max-w-[560px] flex-col rounded-t-[24px] border border-b-0 border-line-strong bg-s1 shadow-[0_-8px_32px_rgba(0,0,0,0.5)] outline-none"
            initial={reduced ? { opacity: 0 } : { y: '100%' }}
            animate={reduced ? { opacity: 1 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: '100%' }}
            transition={reduced ? { duration: 0.1 } : { type: 'spring', stiffness: 380, damping: 34 }}
            drag={reduced ? false : 'y'} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }}
            dragListener={false}
            onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose() }}
          >
            <div className="flex items-center justify-between px-5 pb-2 pt-3">
              <div className="w-11" />
              <div className="h-1 w-10 rounded-full bg-white/15" />
              <div className="flex w-11 justify-end">{headerRight}</div>
            </div>
            <h2 className="px-5 pb-3 text-[1.25rem] font-bold leading-tight">{title}</h2>
            <div className="scroll-area flex-1 px-5 pb-4">{children}</div>
            {footer && (
              <div className="border-t border-line px-5 pt-3" style={{ paddingBottom: 'max(12px, var(--sab))' }}>{footer}</div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
