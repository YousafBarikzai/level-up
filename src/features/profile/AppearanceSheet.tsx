import { Lock, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Sheet } from '../../components/ui/Sheet'
import { Nova } from '../../components/fx/Nova'
import { Button } from '../../components/ui/primitives'
import { useGameStore } from '../../store/useGameStore'
import { COSMETIC_SETS, isUnlocked, novaStage, unlockText, NOVA_PALETTES } from '../../domain/cosmetics'
import { totalXp } from '../../domain/progress'
import { levelFromXp } from '../../domain/levels'
import { longestStreak } from '../../domain/streaks'

export function useCosmeticCtx() {
  const st = useGameStore()
  return { level: levelFromXp(totalXp(st)).level, bestStreak: longestStreak(st.completions), plusDemo: st.plusDemo }
}

export function AppearanceSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const cos = useGameStore((s) => s.cosmetics)
  const set = useGameStore((s) => s.setCosmetic)
  const ctx = useCosmeticCtx()
  const stage = novaStage(ctx.level).stage
  return (
    <Sheet open={open} onClose={onClose} title="Appearance" footer={<Button size="lg" full onClick={onClose}>Done</Button>}>
      <p className="mb-3 text-[0.8125rem] text-ink2">Each set recolours the app and Nova. Unlock more by levelling up and keeping streaks.</p>
      <ul className="space-y-2.5" aria-label="Cosmetic sets">
        {COSMETIC_SETS.map((c) => {
          const ok = isUnlocked(c, ctx)
          const themeOn = cos.theme === c.key
          const novaOn = cos.nova === c.key
          return (
            <li key={c.key} className="card flex items-center gap-3 p-3">
              <div className="relative shrink-0" style={{ filter: ok ? undefined : 'grayscale(.9) brightness(.7)' }}>
                <Nova size={56} stage={stage} skin={c.key} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-semibold leading-tight">
                  {c.name}
                  <span className="inline-block h-3 w-3 rounded-full" style={{ background: NOVA_PALETTES[c.key].accent }} aria-hidden="true" />
                </p>
                <p className="text-[0.75rem] text-ink3">{ok ? c.blurb : unlockText(c)}</p>
                {!ok && c.unlock.kind === 'plus' && <Link to="/plus" onClick={onClose} className="text-[0.75rem] font-semibold text-violet-soft underline">Preview with Plus demo</Link>}
              </div>
              {ok ? (
                <div className="flex flex-col gap-1.5">
                  <button type="button" aria-pressed={themeOn} onClick={() => set('theme', c.key)} className={`press flex h-9 min-w-[72px] items-center justify-center gap-1 rounded-full px-3 text-[0.75rem] font-semibold ${themeOn ? 'bg-violet text-white' : 'bg-s2 text-ink2'}`}>{themeOn && <Check size={13} />}Theme</button>
                  <button type="button" aria-pressed={novaOn} onClick={() => set('nova', c.key)} className={`press flex h-9 min-w-[72px] items-center justify-center gap-1 rounded-full px-3 text-[0.75rem] font-semibold ${novaOn ? 'bg-violet text-white' : 'bg-s2 text-ink2'}`}>{novaOn && <Check size={13} />}Nova</button>
                </div>
              ) : <span role="img" className="flex h-11 w-11 items-center justify-center text-ink3" aria-label="Locked"><Lock size={18} /></span>}
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
