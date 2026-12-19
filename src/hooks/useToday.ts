import { useEffect, useState } from 'react'
import { toLocalDate } from '../domain/dates'

/** Local date string that refreshes at midnight and when the app returns to foreground. */
export function useToday(): string {
  const [today, setToday] = useState(toLocalDate())
  useEffect(() => {
    const refresh = () => setToday((t) => { const n = toLocalDate(); return n === t ? t : n })
    const onVis = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVis)
    const iv = setInterval(refresh, 30_000)
    return () => { document.removeEventListener('visibilitychange', onVis); clearInterval(iv) }
  }, [])
  return today
}
