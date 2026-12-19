import { useUiStore } from '../../store/useUiStore'

export function LiveRegion() {
  const msg = useUiStore((s) => s.announce)
  return <div aria-live="polite" role="status" className="sr-only">{msg}</div>
}
