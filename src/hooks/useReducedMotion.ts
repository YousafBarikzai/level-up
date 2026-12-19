import { useEffect, useState } from 'react'
import { useGameStore } from '../store/useGameStore'

export function useSystemReduced(): boolean {
  const [r, setR] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fn = () => setR(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  return r
}

/** Effective reduced-motion: in-app setting overrides system. */
export function useReducedMotion(): boolean {
  const setting = useGameStore((s) => s.profile?.settings.reducedMotion ?? 'system')
  const sys = useSystemReduced()
  return setting === 'on' ? true : setting === 'off' ? false : sys
}
