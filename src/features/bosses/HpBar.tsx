/** Health bar with a notch where each phase ends. The pale layer lags behind, so every hit is visible. */
export function HpBar({ hp, color, label, phases = 1, tall }: { hp: number; color: string; label: string; phases?: number; tall?: boolean }) {
  const w = `${Math.max(hp, 0) * 100}%`
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hp * 100)}
      className={`relative w-full overflow-hidden rounded-[4px] bg-black/50 ${tall ? 'h-4' : 'h-2.5'}`}>
      <div className="absolute inset-y-0 left-0 bg-white/70" style={{ width: w, transition: 'width 900ms 350ms var(--ease-out)' }} />
      <div className="absolute inset-y-0 left-0" style={{ width: w, transition: 'width 350ms var(--ease-out)', background: `linear-gradient(180deg, rgba(255,255,255,.35), transparent 45%), linear-gradient(90deg, ${color}, #FF5E6E)` }} />
      {Array.from({ length: phases - 1 }, (_, i) => <span key={i} className="absolute inset-y-0 w-[3px] bg-bg" style={{ left: `calc(${((i + 1) / phases) * 100}% - 1.5px)` }} />)}
    </div>
  )
}
