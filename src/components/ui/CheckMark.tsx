/** The completion mark: a hexagon that fills and draws its own tick. */
export function CheckMark({ done, size = 30 }: { done: boolean; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" fill="none">
      <path d="M16 2.5 L27.7 9.25 V22.75 L16 29.5 L4.3 22.75 V9.25 Z" strokeLinejoin="round" strokeWidth="2.2"
        className={`transition-colors ${done ? 'fill-emerald stroke-emerald' : 'fill-transparent stroke-ink3'}`} />
      {done && <path d="M10 16.5l4.3 4.3L22.5 12" className="stroke-bg" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="20" strokeDashoffset="20" style={{ animation: 'draw 0.28s ease-out forwards' }} />}
    </svg>
  )
}
