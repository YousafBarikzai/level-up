import { Check, Minus, Sparkles, Cloud, Users, Palette, Sword, BarChart3, ShieldCheck } from 'lucide-react'
import { Screen } from '../../components/ui/Screen'
import { Switch, SectionHeader } from '../../components/ui/primitives'
import { Nova } from '../../components/fx/Nova'
import { useGameStore } from '../../store/useGameStore'
import { skillXpMap } from '../../domain/progress'
import { weekStart, addDays } from '../../domain/dates'
import { useToday } from '../../hooks/useToday'

const FEATURES = [
  { icon: <Sparkles size={20} />, title: 'Exclusive Nova appearances', body: 'Void and Solar looks, with more planned.' },
  { icon: <BarChart3 size={20} />, title: 'Advanced statistics', body: 'XP by skill and weekly trends.' },
  { icon: <Palette size={20} />, title: 'More cosmetic themes', body: 'Extra colour sets for the whole app.' },
  { icon: <Sword size={20} />, title: 'Advanced boss battles', body: 'Elite bosses with bigger rewards.' },
  { icon: <Cloud size={20} />, title: 'Cloud sync', body: 'Planned. Not available yet.', soon: true },
  { icon: <Users size={20} />, title: 'Multiplayer leagues', body: 'Planned. Not available yet.', soon: true },
]
const ROWS: [string, boolean, boolean | 'soon'][] = [
  ['Quests, skills, streaks, XP and levels', true, true],
  ['Boss battles and custom bosses', true, true],
  ['Friend challenges (peer-to-peer)', true, true],
  ['Backup export and import', true, true],
  ['Nova evolution and share cards', true, true],
  ['Aurora, Ember and Tide themes', true, true],
  ['Void and Solar themes + Nova looks', false, true],
  ['Elite boss battles', false, true],
  ['Advanced statistics', false, true],
  ['Cloud sync', false, 'soon'],
  ['Multiplayer leagues', false, 'soon'],
]

function Cell({ v }: { v: boolean | 'soon' }) {
  return v === 'soon' ? <span className="micro !text-ink3">Soon</span> : v ? <Check size={18} className="text-emerald" aria-label="Included" /> : <Minus size={18} className="text-ink3" aria-label="Not included" />
}

export function PlusScreen() {
  const demo = useGameStore((s) => s.plusDemo)
  const set = useGameStore((s) => s.setPlusDemo)
  const completions = useGameStore((s) => s.completions)
  const skills = useGameStore((s) => s.skills)
  const cosmetic = useGameStore((s) => s.cosmetics.nova)
  const today = useToday()
  const sx = skillXpMap(completions)
  const rows = Object.values(skills).map((s) => ({ s, xp: sx[s.id] ?? 0 })).sort((a, b) => b.xp - a.xp).slice(0, 6)
  const max = Math.max(1, ...rows.map((r) => r.xp))
  const ws = weekStart(today, 1)
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i))
  const perDay = days.map((d) => completions.filter((c) => c.date === d).reduce((t, c) => t + c.xp, 0))
  const dmax = Math.max(1, ...perDay)

  return (
    <Screen title="Level Up Plus" back glow="#F5C451">
      <section className="card relative overflow-hidden p-5 text-center" style={{ background: 'radial-gradient(90% 100% at 50% 0%, rgba(245,196,81,.16), transparent 70%), var(--color-s1)' }}>
        <span className="micro inline-block rounded-full border border-gold/40 bg-gold/10 px-3 py-1 !text-gold">Product preview</span>
        <div className="mt-2 flex justify-center"><Nova size={92} stage={3} skin={demo ? 'solar' : cosmetic} mood="proud" /></div>
        <h2 className="mt-1 text-[1.5rem] font-bold leading-tight">Level Up Plus</h2>
        <p className="mx-auto mt-1 max-w-[30ch] text-ink2">A look at what a future premium tier could add.</p>
      </section>

      <div className="mt-3 flex gap-2.5 rounded-[14px] border border-line-strong bg-s2 p-3 text-[0.8125rem] text-ink2" role="note">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald" aria-hidden="true" />
        <p><b className="text-ink">Nothing is for sale.</b> No payment is taken, no card details are asked for, and nothing here is a subscription. Every core feature stays free.</p>
      </div>

      <section className="card mt-4 flex items-center justify-between gap-3 p-4" aria-label="Premium demo mode">
        <div>
          <p className="font-semibold">Premium demo mode</p>
          <p className="text-[0.8125rem] text-ink3">Try the Plus extras on this device. Switch off any time.</p>
        </div>
        <Switch label="Premium demo mode" checked={demo} onChange={set} />
      </section>

      <section className="mt-7" aria-label="Free versus Plus">
        <SectionHeader title="Free vs Plus" />
        <div className="card overflow-hidden">
          <div className="grid grid-cols-[1fr_52px_52px] items-center gap-1 border-b border-line px-4 py-2.5">
            <span /><span className="micro text-center">Free</span><span className="micro text-center !text-gold">Plus</span>
          </div>
          <ul className="divide-y divide-line">
            {ROWS.map(([label, free, plus]) => (
              <li key={label} className="grid min-h-12 grid-cols-[1fr_52px_52px] items-center gap-1 px-4 py-2">
                <span className="text-[0.875rem]">{label}</span>
                <span className="flex justify-center"><Cell v={free} /></span>
                <span className="flex justify-center"><Cell v={plus} /></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-7" aria-label="Plus features">
        <SectionHeader title="What Plus could add" />
        <div className="grid grid-cols-2 gap-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-s2 text-gold">{f.icon}</span>
              <p className="mt-2 text-[0.9375rem] font-semibold leading-tight">{f.title}</p>
              <p className="mt-1 text-[0.75rem] text-ink3">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-7" aria-label="Advanced statistics">
        <SectionHeader title={demo ? 'Advanced statistics · demo' : 'Advanced statistics · preview'} />
        {demo ? (
          <div className="card space-y-5 p-4">
            <div>
              <p className="mb-2 text-[0.8125rem] font-medium text-ink2">XP by skill</p>
              <ul className="space-y-2">
                {rows.map(({ s, xp }) => (
                  <li key={s.id} className="flex items-center gap-2 text-[0.8125rem]">
                    <span className="w-28 truncate text-ink2">{s.name}</span>
                    <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/5"><span className="block h-full rounded-full" style={{ width: `${(xp / max) * 100}%`, background: s.color }} /></span>
                    <span className="num w-12 text-right">{xp}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 text-[0.8125rem] font-medium text-ink2">XP this week</p>
              <div className="flex h-24 items-end gap-2" role="img" aria-label="XP per day this week">
                {perDay.map((v, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div className="w-full rounded-t-md bg-violet" style={{ height: `${Math.max(4, (v / dmax) * 100)}%`, opacity: v ? 1 : 0.25 }} />
                    <span className="text-[0.6875rem] text-ink3">{'MTWTFSS'[i]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="card p-4 text-[0.875rem] text-ink2">Turn on premium demo mode to see XP by skill and a weekly XP chart built from your own data.</div>
        )}
      </section>
    </Screen>
  )
}
