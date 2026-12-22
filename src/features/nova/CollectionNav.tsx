import { NavLink } from 'react-router-dom'
import { CoinPill } from '../../components/ui/PlayerParts'
import { useGameStore } from '../../store/useGameStore'
import { coinBalance } from '../../domain/coins'

const TABS = [{ to: '/nova', label: 'Nova' }, { to: '/studio', label: 'Studio' }, { to: '/inventory', label: 'Items' }, { to: '/shop', label: 'Shop' }]

/** Ties the four collection screens together. */
export function CollectionNav() {
  const fresh = useGameStore((s) => s.fresh.length)
  return (
    <nav aria-label="Collection" className="mb-3 flex gap-1.5 rounded-[14px] bg-s2 p-1">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} replace className={({ isActive }) => `press relative flex min-h-11 flex-1 items-center justify-center rounded-[10px] text-[0.8125rem] font-semibold ${isActive ? 'bg-s3 text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]' : 'text-ink3'}`}>
          {t.label}{t.to === '/inventory' && fresh > 0 && <span role="img" aria-label={`${fresh} new`} className="num ml-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[0.6875rem] font-bold text-bg">{fresh}</span>}
        </NavLink>
      ))}
    </nav>
  )
}
export function Balance() {
  return <CoinPill amount={useGameStore(coinBalance)} className="!bg-s2" />
}
